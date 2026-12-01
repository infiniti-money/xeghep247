import {parseSearch} from './search.ts';
import {lookupTrips} from './search-repository.ts';
import type {SearchEnv} from './search-repository.ts';
type Env = SearchEnv & { ALLOWED_ORIGINS?: string };
export default {async fetch(request:Request, env:Env={}):Promise<Response>{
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
  if(!origin||!["/health","/trips/search"].includes(url.pathname)||request.headers.get("Access-Control-Request-Method")!=="GET"||request.headers.get("Access-Control-Request-Headers")) return json({error:"invalid_preflight"},400);
  headers.set("Access-Control-Allow-Methods","GET");
  headers.set("Vary","Origin, Access-Control-Request-Method, Access-Control-Request-Headers");
  return new Response(null,{status:204,headers});
 }
 if(request.method==="GET"&&url.pathname==="/health")return json({service:"xeghep247-api",status:"ok",database:"not_configured"});
 if(url.pathname==="/trips/search"){
  if(request.method!=="GET"){headers.set("Allow","GET");return new Response(null,{status:405,headers});}
  const query=parseSearch(url);
  if(!query)return json({error:"invalid_search"},400);
  const results=await lookupTrips(query,env);
  if(results)return json(results);
  return json({error:"search_not_configured"},503);
 }
 return json({error:"not_found"},404);
}};
