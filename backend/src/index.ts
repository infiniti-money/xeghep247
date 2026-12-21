import {parseSearch} from './search.ts';
import {lookupTrips} from './search-repository.ts';
import type {SearchEnv} from './search-repository.ts';
import {authenticate} from './auth.ts';
import type {IdentityProvider} from './auth.ts';
import {createSupabaseIdentityProvider} from './supabase-identity.ts';
import {decodeDetail,decodeSeats} from './trip-detail.mjs';
export type DetailProvider={detail(id:string):Promise<unknown>;seats(id:string,from:number,to:number):Promise<unknown>};
import {handleCommand} from './command-handler.ts';
import type {CommandProvider} from './command-handler.ts';
import {createSupabaseCommandProvider} from './supabase-command.ts';
import {decodeDashboard} from './dashboard.mjs';
import {createSupabaseDetailProvider,createSupabaseDashboardProvider} from './supabase-read.ts';
import type {Role} from './auth.ts';
// Provider phải giới hạn dữ liệu theo actorId và quyền ở database, không lấy ID từ URL.
export type DashboardProvider={summary(actorId:string,role:Role):Promise<unknown>};
type Env = SearchEnv & { ALLOWED_ORIGINS?: string };
export function createWorker(provider?:IdentityProvider,details?:DetailProvider,commands?:CommandProvider,dashboard?:DashboardProvider){return {async fetch(request:Request, env:Env={}):Promise<Response>{
 const identity=provider??createSupabaseIdentityProvider(env);
 const commandProvider=commands??createSupabaseCommandProvider(env);
 const detailProvider=details??createSupabaseDetailProvider(env);
 const dashboardProvider=dashboard??createSupabaseDashboardProvider(env);
 const url=new URL(request.url);
 const origin=request.headers.get("Origin");
 const allowed=(env.ALLOWED_ORIGINS??"").split(",").map(x=>x.trim()).filter(x=>{
  try { const u=new URL(x); return u.protocol==="https:"&&u.origin===x; } catch { return false; }
 });
 const headers=new Headers({"Cache-Control":"no-store","Vary":"Origin"});
 if(origin&&allowed.includes(origin)) headers.set("Access-Control-Allow-Origin",origin);
 const json=(body:unknown,status=200)=>Response.json(body,{status,headers});
 if(origin&&!allowed.includes(origin)) return json({error:"origin_not_allowed"},403);
 if(request.method==="OPTIONS"&&url.pathname==="/commands"){
  const requested=(request.headers.get("Access-Control-Request-Headers")??"").toLowerCase().split(",").map(x=>x.trim());
  if(!origin||request.headers.get("Access-Control-Request-Method")!=="POST"||requested.length!==3||new Set(requested).size!==3||!requested.every(x=>["authorization","content-type","idempotency-key"].includes(x)))return json({error:"invalid_preflight"},400);
  headers.set("Access-Control-Allow-Methods","POST");headers.set("Access-Control-Allow-Headers","Authorization, Content-Type, Idempotency-Key");headers.set("Vary","Origin, Access-Control-Request-Method, Access-Control-Request-Headers");return new Response(null,{status:204,headers});
 }
 if(request.method==="OPTIONS"){
  const requested=request.headers.get("Access-Control-Request-Headers")?.trim().toLowerCase();
  if(!origin||!["/health","/trips/search","/profile","/trips/detail","/trips/seats","/dashboard"].includes(url.pathname)||request.headers.get("Access-Control-Request-Method")!=="GET"||(requested&&(!["/profile","/dashboard"].includes(url.pathname)||requested!=="authorization"))) return json({error:"invalid_preflight"},400);
  if(["/profile","/dashboard"].includes(url.pathname)&&requested==="authorization")headers.set("Access-Control-Allow-Headers","Authorization");
  headers.set("Access-Control-Allow-Methods","GET");
  headers.set("Vary","Origin, Access-Control-Request-Method, Access-Control-Request-Headers");
  return new Response(null,{status:204,headers});
 }
 if(request.method==="GET"&&url.pathname==="/health")return json({service:"xeghep247-api",status:"ok",database:"not_configured"});
 if(url.pathname==="/commands"){
  if(request.method!=="POST"){headers.set("Allow","POST");return new Response(null,{status:405,headers});}
  const result=await handleCommand(request,identity,commandProvider);return json(result.body,result.status);
 }
 if(url.pathname==="/dashboard"){
  if(request.method!=="GET"){headers.set("Allow","GET");return new Response(null,{status:405,headers});}
  if(url.search)return json({error:"invalid_dashboard_query"},400);
  if(!dashboardProvider)return json({error:"dashboard_not_configured"},503);
  const result=await authenticate(request,identity);if(result.status!==200)return json({error:result.error},result.status);
  if(!result.actor.isVerified)return json({error:"forbidden"},403);
  try{const dto=decodeDashboard(await dashboardProvider.summary(result.actor.id,result.actor.role),result.actor.role);return dto?json(dto):json({error:"dashboard_unavailable"},503);}catch{return json({error:"dashboard_unavailable"},503);}
 }
 if(url.pathname==="/profile"){
  if(request.method!=="GET"){headers.set("Allow","GET");return new Response(null,{status:405,headers});}
  const result=await authenticate(request,identity);
  if(result.status!==200)return json({error:result.error},result.status);
  return json({profile:result.actor});
 }
 if(url.pathname==="/trips/detail"||url.pathname==="/trips/seats"){
  if(request.method!=="GET"){headers.set("Allow","GET");return new Response(null,{status:405,headers});}
  const id=url.searchParams.get("id")??"";
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return json({error:"invalid_trip"},400);
  const fromRaw=url.searchParams.get("from"),toRaw=url.searchParams.get("to"),from=Number(fromRaw),to=Number(toRaw);
  const seatRequest=url.pathname==="/trips/seats";
  if(seatRequest&&(!fromRaw||!toRaw||!/^\d{1,5}$/.test(fromRaw)||!/^\d{1,5}$/.test(toRaw)||from<0||to<=from||to>10000))return json({error:"invalid_segment"},400);
  if(!detailProvider)return json({error:"detail_not_configured"},503);
  try{
   const detail=decodeDetail(await detailProvider.detail(id),id);
   if(!detail)return json({error:"detail_unavailable"},503);
   if(!seatRequest)return json(detail);
   if(detail.service==="cargo"||!detail.stops.some((s:{index:number})=>s.index===from)||!detail.stops.some((s:{index:number})=>s.index===to))return json({error:"invalid_segment"},400);
   const inventory=decodeSeats(await detailProvider.seats(id,from,to),id,from,to);
   return inventory?json(inventory):json({error:"inventory_unavailable"},503);
  }catch{return json({error:"detail_unavailable"},503);}
 }
 if(url.pathname==="/trips/search"){
  if(request.method!=="GET"){headers.set("Allow","GET");return new Response(null,{status:405,headers});}
  const query=parseSearch(url);
  if(!query)return json({error:"invalid_search"},400);
  const results=await lookupTrips(query,env);
  if(results)return json(results);
  return json({error:"search_not_configured"},503);
 }
 return json({error:"not_found"},404);
}};}
// Mặc định chưa gắn nhà cung cấp xác thực production.
export default createWorker();
