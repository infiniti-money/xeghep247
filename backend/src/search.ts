export type Search = { service: 'cargo'|'passenger'|'tourism'; origin: string; destination: string; date: string; quantity: number; volume?: number; returnDate?: string; charter?: boolean };
const placeKey=(value:string)=>value.normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLocaleLowerCase('vi').replace(/\s+/g,' ').trim();
const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(new Date(value+'T00:00:00Z').getTime())&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
export function parseSearch(url: URL): Search | null {
 const p=url.searchParams;
 const allowed=new Set(['service','origin','destination','date','quantity','volume','returnDate','charter']);
 const keys=[...p.keys()];
 if(keys.some(key=>!allowed.has(key))||new Set(keys).size!==keys.length) return null;
 const service=p.get('service');
 if(service!=='cargo'&&service!=='passenger'&&service!=='tourism') return null;
 const origin=(p.get('origin')??'').trim(), destination=(p.get('destination')??'').trim();
 const date=p.get('date')??'', raw=p.get('quantity')??'';
 if(!origin||!destination||origin.length>120||destination.length>120||placeKey(origin)===placeKey(destination)) return null;
 if(!validDate(date)||!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
 const quantity=Number(raw);
 const maxQuantity=service==='cargo'?10000:16;
 if(!Number.isFinite(quantity)||quantity<=0||quantity>maxQuantity||(service!=='cargo'&&!Number.isInteger(quantity))) return null;
 const volumeRaw=p.get('volume'), returnDate=p.get('returnDate'), charterRaw=p.get('charter');
 const charter=charterRaw===null?false:charterRaw==='true'?true:charterRaw==='false'?false:null;
 if(charter===null||(charterRaw!==null&&(service!=='tourism'||returnDate===null)))return null;
 if(service==='cargo'){
  if(volumeRaw===null||!/^\d+(\.\d{1,2})?$/.test(volumeRaw)||Number(volumeRaw)<0.01||Number(volumeRaw)>100000||returnDate!==null) return null;
  return {service,origin,destination,date,quantity,volume:Number(volumeRaw)};
 }
 if(volumeRaw!==null) return null;
 if(returnDate!==null){
  if(service!=='tourism'||!validDate(returnDate)||returnDate<date) return null;
  return {service,origin,destination,date,quantity,returnDate,charter};
 }
 return {service,origin,destination,date,quantity};
}
