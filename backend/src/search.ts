export type Search = { service: 'cargo'|'passenger'|'tourism'; origin: string; destination: string; date: string; quantity: number; volume?: number; returnDate?: string };
export function parseSearch(url: URL): Search | null {
 const p=url.searchParams;
 const service=p.get('service');
 if(service!=='cargo'&&service!=='passenger'&&service!=='tourism') return null;
 const origin=(p.get('origin')??'').trim(), destination=(p.get('destination')??'').trim();
 const date=p.get('date')??'', raw=p.get('quantity')??'';
 if(!origin||!destination||origin.length>120||destination.length>120||origin.toLowerCase()===destination.toLowerCase()) return null;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
 const d=new Date(date+'T00:00:00Z');
 if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date) return null;
 if(!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
 const quantity=Number(raw);
 if(quantity<=0||quantity>(service==='cargo'?100000:100)||(service!=='cargo'&&!Number.isInteger(quantity))) return null;
 const volumeRaw=p.get('volume'), returnDate=p.get('returnDate');
 if(service==='cargo'){
  if(volumeRaw===null||!/^\d+(\.\d{1,2})?$/.test(volumeRaw)||Number(volumeRaw)<=0||Number(volumeRaw)>100000||returnDate!==null) return null;
  return {service,origin,destination,date,quantity,volume:Number(volumeRaw)};
 }
 if(volumeRaw!==null) return null;
 if(returnDate!==null){
  if(service!=='tourism'||!/^\d{4}-\d{2}-\d{2}$/.test(returnDate)||returnDate<date) return null;
  const back=new Date(returnDate+'T00:00:00Z');
  if(!Number.isFinite(back.getTime())||back.toISOString().slice(0,10)!==returnDate) return null;
  return {service,origin,destination,date,quantity,returnDate};
 }
 return {service,origin,destination,date,quantity};
}
