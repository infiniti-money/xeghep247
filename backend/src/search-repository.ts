import type {Search} from './search.ts';
export type SearchEnv={SEARCH_ENABLED?:string;SUPABASE_URL?:string;SUPABASE_SECRET_KEY?:string};
type Trip={id:string;service:Search['service'];departureTime:string;arrivalTime:string};
type Results={version:1;trips:Trip[]};
// Chỉ dùng dữ liệu tối thiểu từ RPC; không chuyển tiếp trường ngoài hợp đồng.
function decode(body:unknown,service:Search['service']):Results|null{
 if(!body||typeof body!=='object')return null;
 const data=body as {version?:unknown;trips?:unknown};
 if(data.version!==1||!Array.isArray(data.trips)||data.trips.length>100)return null;
 const trips:Trip[]=[],seen=new Set<string>();
 const timestamp=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().replace('.000Z','Z')===v;
 for(const row of data.trips){
  if(!row||typeof row.id!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.id))||seen.has(row.id.toLowerCase())||row.service!==service||!timestamp(row.departureTime)||!timestamp(row.arrivalTime)||Date.parse(row.arrivalTime)<=Date.parse(row.departureTime))return null;
  seen.add(row.id.toLowerCase());trips.push({id:row.id,service,departureTime:row.departureTime,arrivalTime:row.arrivalTime});
 }
 return {version:1,trips};
}
export async function lookupTrips(query:Search,env:SearchEnv,fetcher:typeof fetch=fetch):Promise<Results|null>{
 // Khứ hồi phải kiểm tra cả hai chiều; tuyệt đối không bỏ qua ngày về.
 if(env.SEARCH_ENABLED!=='true'||query.returnDate!==undefined)return null;
 let target:URL;
 try{
  const u=new URL(env.SUPABASE_URL??'');
  if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/.test(u.hostname))||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return null;
  target=new URL('/rest/v1/rpc/search_trips_v1',u);
 }catch{return null;}
 const key=env.SUPABASE_SECRET_KEY;
 if(!key||!(/^sb_secret_[A-Za-z0-9_-]+$/.test(key)))return null;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
 try{
  const res=await fetcher(target,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_service:query.service,p_origin:query.origin,p_destination:query.destination,p_date:query.date,p_quantity:query.quantity,p_volume:query.volume??null}),signal:controller.signal,redirect:'error',cache:'no-store'});
  if(res.status!==200||!res.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return null;
  const body=await res.json();if(controller.signal.aborted)return null;return decode(body,query.service);
 }catch{return null;}finally{clearTimeout(timer);}
}
