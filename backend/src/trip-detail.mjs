const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const time=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().replace(".000Z","Z")===v;
export function decodeDetail(value,id){
 if(!value||value.version!==1||value.id!==id||!uuid.test(id)||!["passenger","tourism","cargo"].includes(value.service)||!Array.isArray(value.stops)||value.stops.length<2||value.stops.length>100)return null;
 const stops=[];let last=-1,eta="";
 for(const s of value.stops){
  if(!s||!Number.isInteger(s.index)||s.index<=last||s.index>10000||typeof s.place!=="string"||!s.place.trim()||s.place.length>120||!time(s.eta)||s.eta<eta)return null;
  last=s.index;eta=s.eta;stops.push({index:s.index,place:s.place,eta:s.eta});
 }
 return {version:1,id,service:value.service,stops};
}
export function decodeSeats(value,id,from,to){
 if(!value||value.version!==1||value.id!==id||!uuid.test(id)||value.from!==from||value.to!==to||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<=from||!Array.isArray(value.seats)||value.seats.length>100)return null;
 const seats=[],codes=new Set(),positions=new Set();
 for(const s of value.seats){
  if(!s||typeof s.code!=="string"||!(/^[A-Za-z0-9_-]{1,12}$/).test(s.code)||codes.has(s.code)||!Number.isInteger(s.row)||s.row<1||s.row>100||!Number.isInteger(s.column)||s.column<1||s.column>6||typeof s.available!=="boolean")return null;
  const p=s.row+":"+s.column;if(positions.has(p))return null;
  codes.add(s.code);positions.add(p);seats.push({code:s.code,row:s.row,column:s.column,available:s.available});
 }
 return {version:1,id,from,to,seats};
}
