// Biên dữ liệu ghi dùng chung; không nhận actor, role, trạng thái hoặc giá tự xác nhận từ client.
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const num=(v:unknown,min:number,max:number,integer=false):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&(integer?Number.isInteger(v):Math.abs(v*100-Math.round(v*100))<1e-7);
const time=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().replace('.000Z','Z')===v;
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export type Command=
 | {kind:'cargo:create';pickupPlaceId:string;dropoffPlaceId:string;pickupFrom:string;pickupUntil:string;weightKg:number;volumeM3:number;cargoType:string}
 | {kind:'trip:create';vehicleId:string;service:'cargo'|'passenger'|'tourism';originPlaceId:string;destinationPlaceId:string;departureTime:string;arrivalTime:string;capacity:number;volumeM3:number|null;stopIds:string[];tourKind:'one'|'round'|'charter'|null;returnDeparture:string|null}
 | {kind:'cargo:confirm'|'cargo:cancel';matchId:string}
 | {kind:'seat:hold';bookingId:string;seatCodes:string[]}
 | {kind:'seat:confirm'|'seat:cancel';bookingId:string};
export function parseCommand(input:unknown):Command|null{
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const v=input as Record<string,unknown>;
 switch(v.kind){
 case 'cargo:create':
  if(!exact(v,['kind','pickupPlaceId','dropoffPlaceId','pickupFrom','pickupUntil','weightKg','volumeM3','cargoType'])||!uuid(v.pickupPlaceId)||!uuid(v.dropoffPlaceId)||v.pickupPlaceId.toLowerCase()===v.dropoffPlaceId.toLowerCase()||!time(v.pickupFrom)||!time(v.pickupUntil)||v.pickupUntil<v.pickupFrom||!num(v.weightKg,.01,100000)||!num(v.volumeM3,.01,1000)||!text(v.cargoType,80))return null;
  return {kind:v.kind,pickupPlaceId:v.pickupPlaceId,dropoffPlaceId:v.dropoffPlaceId,pickupFrom:v.pickupFrom,pickupUntil:v.pickupUntil,weightKg:v.weightKg,volumeM3:v.volumeM3,cargoType:v.cargoType.trim()};
 case 'trip:create':{
  if(!exact(v,['kind','vehicleId','service','originPlaceId','destinationPlaceId','departureTime','arrivalTime','capacity','volumeM3','stopIds','tourKind','returnDeparture'])||!uuid(v.vehicleId)||!uuid(v.originPlaceId)||!uuid(v.destinationPlaceId)||!time(v.departureTime)||!time(v.arrivalTime)||v.arrivalTime<=v.departureTime||!Array.isArray(v.stopIds)||v.stopIds.length>8||!v.stopIds.every(uuid))return null;
  const ids=[v.originPlaceId,...v.stopIds,v.destinationPlaceId].map(s=>s.toLowerCase());if(new Set(ids).size!==ids.length)return null;
  const service=v.service;if(service!=='cargo'&&service!=='passenger'&&service!=='tourism')return null;
  if(service==='cargo'){if(!num(v.capacity,.01,100000)||!num(v.volumeM3,.01,1000))return null;}
  else if(!num(v.capacity,1,100,true)||v.volumeM3!==null)return null;
  if(service==='tourism'){
   if(v.tourKind!=='one'&&v.tourKind!=='round'&&v.tourKind!=='charter')return null;
   if(v.tourKind==='round'){if(!time(v.returnDeparture)||v.returnDeparture<v.arrivalTime)return null;}
   else if(v.returnDeparture!==null)return null;
  }else if(v.tourKind!==null||v.returnDeparture!==null||v.stopIds.length!==0)return null;
  return {kind:v.kind,vehicleId:v.vehicleId,service,originPlaceId:v.originPlaceId,destinationPlaceId:v.destinationPlaceId,departureTime:v.departureTime,arrivalTime:v.arrivalTime,capacity:v.capacity as number,volumeM3:v.volumeM3 as number|null,stopIds:[...v.stopIds],tourKind:v.tourKind as 'one'|'round'|'charter'|null,returnDeparture:v.returnDeparture as string|null};
 }
 case 'cargo:confirm':case 'cargo:cancel':
  return exact(v,['kind','matchId'])&&uuid(v.matchId)?{kind:v.kind,matchId:v.matchId}:null;
 case 'seat:hold':
  if(!exact(v,['kind','bookingId','seatCodes'])||!uuid(v.bookingId)||!Array.isArray(v.seatCodes)||v.seatCodes.length<1||v.seatCodes.length>100||!v.seatCodes.every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,12}$/.test(x))||new Set(v.seatCodes).size!==v.seatCodes.length)return null;
  return {kind:v.kind,bookingId:v.bookingId,seatCodes:[...v.seatCodes]};
 case 'seat:confirm':case 'seat:cancel':
  return exact(v,['kind','bookingId'])&&uuid(v.bookingId)?{kind:v.kind,bookingId:v.bookingId}:null;
 default:return null;
 }
}
