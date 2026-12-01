import {parseSearch} from './search.ts';
import {lookupTrips} from './search-repository.ts';
import type {SearchEnv} from './search-repository.ts';
import {authenticate} from './auth.ts';
import type {IdentityProvider} from './auth.ts';
type Env = SearchEnv & { ALLOWED_ORIGINS?: string };
export function createWorker(provider?:IdentityProvider){return {async fetch(request:Request, env:Env={}):Promise<Response>{
 const url=new URL(request.url);
 const origin=request.headers.get("Origin");
 const allowed=(env.ALLOWED_ORIGINS??"").split(",").map(x=>x.trim()).filter(x=>{
  try { const u=new URL(x); return u.protocol==="https:"&&u.origin===x; } catch { return false; }
 });
 const headers=new Headers({"Cache-Control":"no-store","Vary":"Origin"});
 if(origin&&allowed.includes(origin)) headers.set("Access-Control-Allow-Origin",origin);
 const json=(body:unknown,status=200)=>Response.json(body,{status,headers});
 if(origin&&!allowed.includes(origin)) return json({error:"origin_not_allowed"},403);
 if(request.method==="OPTIONS"){
  const requested=request.headers.get("Access-Control-Request-Headers")?.trim().toLowerCase();
  if(!origin||!["/health","/trips/search","/profile"].includes(url.pathname)||request.headers.get("Access-Control-Request-Method")!=="GET"||(requested&&(url.pathname!=="/profile"||requested!=="authorization"))) return json({error:"invalid_preflight"},400);
  if(url.pathname==="/profile"&&requested==="authorization")headers.set("Access-Control-Allow-Headers","Authorization");
  headers.set("Access-Control-Allow-Methods","GET");
  headers.set("Vary","Origin, Access-Control-Request-Method, Access-Control-Request-Headers");
  return new Response(null,{status:204,headers});
 }
 if(request.method==="GET"&&url.pathname==="/health")return json({service:"xeghep247-api",status:"ok",database:"not_configured"});
 if(url.pathname==="/profile"){
  if(request.method!=="GET"){headers.set("Allow","GET");return new Response(null,{status:405,headers});}
  const result=await authenticate(request,provider);
  if(result.status!==200)return json({error:result.error},result.status);
  return json({profile:result.actor});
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
