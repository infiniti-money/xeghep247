import type {Search} from './search.ts';
export type SearchEnv={SEARCH_ENABLED?:string;SUPABASE_URL?:string;SUPABASE_SECRET_KEY?:string};
type Stop={index:number;name:string};
type Trip={id:string;service:Search['service'];departureTime:string;arrivalTime:string;vehicleType?:string;stops?:Stop[];returnTrip?:Omit<Trip,'returnTrip'>};
type Results={version:1;trips:Trip[]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const timestamp=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().replace('.000Z','Z')===v;
function decodeTrip(row:unknown,service:Search['service'],seen:Set<string>,withTourism:boolean):Trip|null{
 if(!row||typeof row!=='object')return null;
 const x=row as Record<string,unknown>;
 if(typeof x.id!=='string'||!uuid.test(x.id)||seen.has(x.id.toLowerCase())||x.service!==service||!timestamp(x.departureTime)||!timestamp(x.arrivalTime)||Date.parse(x.arrivalTime)<=Date.parse(x.departureTime))return null;
 const trip:Trip={id:x.id,service,departureTime:x.departureTime,arrivalTime:x.arrivalTime};
 if(withTourism){
  if(typeof x.vehicleType!=='string'||!x.vehicleType.trim()||x.vehicleType.length>40||!Array.isArray(x.stops)||x.stops.length>10)return null;
  const stops:Stop[]=[];
  for(let position=0;position<x.stops.length;position++){
   const item=x.stops[position];
   if(!item||typeof item!=='object')return null;
   const s=item as Record<string,unknown>;
   // Chỉ nhận chỉ mục liên tục theo đúng thứ tự tuyến, tránh đảo/lặp/bỏ điểm dừng.
   if(s.index!==position||typeof s.name!=='string'||!s.name.trim()||s.name.length>120)return null;
   stops.push({index:position,name:s.name.trim()});
  }
  trip.vehicleType=x.vehicleType.trim();trip.stops=stops;
 }
 seen.add(x.id.toLowerCase());
 return trip;
}
export function decodeSearchResults(body:unknown,service:Search['service'],roundtrip:boolean):Results|null{
 if(!body||typeof body!=='object')return null;
 const data=body as {version?:unknown;trips?:unknown};
 if(data.version!==1||!Array.isArray(data.trips)||data.trips.length>100)return null;
 const trips:Trip[]=[],seen=new Set<string>();
 for(const row of data.trips){
  const trip=decodeTrip(row,service,seen,roundtrip);
  if(!trip)return null;
  if(roundtrip){
   const back=decodeTrip((row as Record<string,unknown>).returnTrip,'tourism',seen,true);
   if(!back||Date.parse(back.departureTime)<Date.parse(trip.arrivalTime))return null;
   trip.returnTrip=back;
  }else if((row as Record<string,unknown>).returnTrip!==undefined)return null;
  trips.push(trip);
 }
 return {version:1,trips};
}
export async function lookupTrips(query:Search,env:SearchEnv,fetcher:typeof fetch=fetch):Promise<Results|null>{
 if(env.SEARCH_ENABLED!=='true'||(query.returnDate!==undefined&&query.service!=='tourism'))return null;
 let target:URL;
 try{
  const u=new URL(env.SUPABASE_URL??'');
  if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/.test(u.hostname))||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return null;
  target=new URL(query.returnDate?'/rest/v1/rpc/search_tourism_roundtrip_v1':'/rest/v1/rpc/search_trips_v1',u);
 }catch{return null;}
 const key=env.SUPABASE_SECRET_KEY;
 if(!key||!(/^sb_secret_[A-Za-z0-9_-]+$/.test(key)))return null;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
 try{
  const body=query.returnDate
   ?{p_origin:query.origin,p_destination:query.destination,p_date:query.date,p_return_date:query.returnDate,p_quantity:query.quantity,p_charter:query.charter??false}
   :{p_service:query.service,p_origin:query.origin,p_destination:query.destination,p_date:query.date,p_quantity:query.quantity,p_volume:query.volume??null};
  const res=await fetcher(target,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:controller.signal,redirect:'error',cache:'no-store'});
  if(res.status!==200||!res.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return null;
  const data=await res.json();if(controller.signal.aborted)return null;
  return decodeSearchResults(data,query.service,query.returnDate!==undefined);
 }catch{return null;}finally{clearTimeout(timer);}
}
