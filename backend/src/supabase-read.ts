import type {Role} from "./auth.ts";
export type SupabaseReadEnv={SUPABASE_URL?:string;SUPABASE_SECRET_KEY?:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function rpcClient(env:SupabaseReadEnv,fetcher:typeof fetch){
 let base:URL;
 try{
  const u=new URL(env.SUPABASE_URL??"");
  if(u.protocol!=="https:"||!(/^[a-z0-9-]+\.supabase\.co$/.test(u.hostname))||u.username||u.password||u.port||u.pathname!=="/"||u.search||u.hash)return undefined;
  base=u;
 }catch{return undefined;}
 const key=env.SUPABASE_SECRET_KEY;
 if(!key||!/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return undefined;
 return async(name:string,args:Record<string,unknown>):Promise<unknown|null>=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
  try{
   const response=await fetcher(new URL("/rest/v1/rpc/"+name,base),{
    method:"POST",headers:{apikey:key,"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify(args),redirect:"error",cache:"no-store",signal:controller.signal
   });
   if(controller.signal.aborted||response.status!==200||!/^application\/json(?:\s*;|$)/i.test(response.headers.get("content-type")??""))return null;
   const body:unknown=await response.json();
   return controller.signal.aborted?null:body;
  }catch{return null;}finally{clearTimeout(timer);}
 };
}
export type DetailProvider={detail(id:string):Promise<unknown>;seats(id:string,from:number,to:number):Promise<unknown>};
export type DashboardProvider={summary(actorId:string,role:Role):Promise<unknown>};
export function createSupabaseDetailProvider(env:SupabaseReadEnv,fetcher:typeof fetch=fetch):DetailProvider|undefined{
 const rpc=rpcClient(env,fetcher);if(!rpc)return undefined;
 return {
  async detail(id){if(!uuid.test(id))return null;return rpc("trip_detail_v1",{p_trip:id});},
  async seats(id,from,to){
   if(!uuid.test(id)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<=from)return null;
   const rows=await rpc("available_trip_seats_v1",{p_trip:id,p_from:from,p_to:to});
   if(!Array.isArray(rows)||rows.length>100)return null;
   const seats:{code:string;row:number;column:number;available:boolean}[]=[];
   for(const row of rows){
    if(!row||typeof row!=="object")return null;
    const s=row as {seat_code?:unknown;row_number?:unknown;column_number?:unknown;available?:unknown};
    if(typeof s.seat_code!=="string"||typeof s.row_number!=="number"||!Number.isInteger(s.row_number)||typeof s.column_number!=="number"||!Number.isInteger(s.column_number)||typeof s.available!=="boolean")return null;
    seats.push({code:s.seat_code,row:s.row_number,column:s.column_number,available:s.available});
   }
   return {version:1,id,from,to,seats};
  }
 };
}
export function createSupabaseDashboardProvider(env:SupabaseReadEnv,fetcher:typeof fetch=fetch):DashboardProvider|undefined{
 const rpc=rpcClient(env,fetcher);if(!rpc)return undefined;
 return {async summary(actorId,role){
  if(!uuid.test(actorId)||!["passenger","shipper","driver","admin"].includes(role))return null;
  return rpc("dashboard_summary_v1",{p_actor:actorId,p_role:role});
 }};
}
