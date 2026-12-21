import type {Role} from './auth.ts';
import {decodeDashboard} from './dashboard.mjs';
type Env={DASHBOARD_ENABLED?:string;SUPABASE_URL?:string;SUPABASE_SECRET_KEY?:string};
// Chỉ dùng phía máy chủ. Chưa gắn vào Worker mặc định.
export function createDashboardRepository(env:Env,fetcher:typeof fetch=fetch){
 if(env.DASHBOARD_ENABLED!=='true')return undefined;
 const secret=env.SUPABASE_SECRET_KEY;
 if(!secret||!/^sb_secret_[A-Za-z0-9_-]+$/.test(secret))return undefined;
 let target:URL;
 try{const u=new URL(env.SUPABASE_URL??'');if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/).test(u.hostname)||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return undefined;target=new URL('/rest/v1/rpc/dashboard_summary_v1',u);}catch{return undefined;}
 return {async summary(actorId:string,role:Role){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(actorId)||!['driver','passenger','shipper','admin'].includes(role))return null;
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),5000);
  try{
   const res=await fetcher(target,{method:'POST',headers:{apikey:secret,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_actor:actorId,p_role:role}),cache:'no-store',redirect:'error',signal:c.signal});
   if(res.status!==200||!res.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return null;
   const data=await res.json();return c.signal.aborted?null:decodeDashboard(data,role);
  }catch{return null;}finally{clearTimeout(timer);}
 }};
}
