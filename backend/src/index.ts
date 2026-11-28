import {parseSearch} from './search.ts';
export default {async fetch(request:Request):Promise<Response>{
 const url=new URL(request.url);
 const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
 if(request.method==="GET"&&url.pathname==="/health")return json({service:"xeghep247-api",status:"ok",database:"not_configured"});
 if(url.pathname==="/trips/search"){
  if(request.method!=="GET")return new Response(null,{status:405,headers:{Allow:"GET","Cache-Control":"no-store"}});
  if(!parseSearch(url))return json({error:"invalid_search"},400);
  // No public data until a privacy-safe database query is implemented.
  return json({error:"search_not_configured"},503);
 }
 return json({error:"not_found"},404);
}};
