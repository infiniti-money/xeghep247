// Chỉ chấp nhận hợp đồng phiên bản 1; không đưa địa chỉ, tọa độ hoặc thông tin tài xế vào UI.
function parseResults(body, service, expectsReturn) {
  if (!body || body.version !== 1 || !Array.isArray(body.trips) || body.trips.length > 100) return null;
  const ids = new Set(), trips = [];
  for (const item of body.trips) {
    if (!item || typeof item.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id) || ids.has(item.id.toLowerCase()) || item.service !== service) return null;
    const timestamp = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().replace(".000Z","Z") === value;
    if (!timestamp(item.departureTime) || !timestamp(item.arrivalTime) || Date.parse(item.arrivalTime) <= Date.parse(item.departureTime)) return null;
    ids.add(item.id.toLowerCase());
    const trip={id:item.id, service:item.service, departureTime:item.departureTime, arrivalTime:item.arrivalTime};
    if(expectsReturn){
      const back=item.returnTrip;
      if(!back||typeof back.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(back.id)||ids.has(back.id.toLowerCase())||back.service!=="tourism"||!timestamp(back.departureTime)||!timestamp(back.arrivalTime)||Date.parse(back.arrivalTime)<=Date.parse(back.departureTime)||Date.parse(back.departureTime)<Date.parse(item.arrivalTime))return null;
      const safeStops=stops=>Array.isArray(stops)&&stops.length<=10&&stops.every(s=>s&&Number.isInteger(s.index)&&s.index>=0&&typeof s.name==="string"&&s.name.trim()&&s.name.length<=120);
      if(typeof item.vehicleType!=="string"||item.vehicleType.length>40||!safeStops(item.stops)||typeof back.vehicleType!=="string"||back.vehicleType.length>40||!safeStops(back.stops))return null;
      ids.add(back.id.toLowerCase());
      trip.vehicleType=item.vehicleType;trip.stops=item.stops;
      trip.returnTrip={id:back.id,service:"tourism",departureTime:back.departureTime,arrivalTime:back.arrivalTime,vehicleType:back.vehicleType,stops:back.stops};
    }else if(item.returnTrip!==undefined)return null;
    trips.push(trip);
  }
  return {status:"success", trips};
}
const validDate = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
};
const comparablePlace = value => value.normalize("NFKC").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLocaleLowerCase("vi").replace(/\s+/g," ").trim();
function validSearchQuery(query) {
  if (!query || !["cargo","passenger","tourism"].includes(query.service)) return false;
  if (typeof query.origin !== "string" || typeof query.destination !== "string" ||
      !query.origin.trim() || !query.destination.trim() ||
      query.origin.trim().length > 160 || query.destination.trim().length > 160 ||
      comparablePlace(query.origin) === comparablePlace(query.destination)) return false;
  if (!validDate(query.date)) return false;
  const quantity = Number(query.quantity);
  if (!Number.isFinite(quantity)) return false;
  if (query.service === "cargo") {
    const volume = Number(query.volume);
    if (quantity < 0.1 || quantity > 10000 || !Number.isFinite(volume) || volume < 0.01 || volume > 100000) return false;
  } else if (!Number.isInteger(quantity) || quantity < 1 || quantity > 16 || query.volume != null) return false;
  if(query.charter!=null&&typeof query.charter!=="boolean")return false;
  if(query.charter===true&&(query.service!=="tourism"||query.returnDate==null))return false;
  if (query.returnDate != null) {
    if (query.service !== "tourism" || !validDate(query.returnDate) || query.returnDate < query.date) return false;
  }
  return true;
}
export async function searchTrips(base, query, {fetcher=fetch, timeoutMs=5000, signal}={}) {
  let url;
  try {
    url=new URL(base);
    if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/") return "unconfigured";
  } catch {return "unconfigured";}
  // Chặn truy vấn sai ngay tại biên giao diện; Worker vẫn phải tự xác thực độc lập.
  if (!validSearchQuery(query)) return "invalid";
  const target=new URL("/trips/search",url);
  for(const key of ["service","origin","destination","date","quantity"]) target.searchParams.set(key,String(query[key]));
  for(const key of ["volume","returnDate"]) if(query[key]!=null) target.searchParams.set(key,String(query[key]));
  if(query.charter===true)target.searchParams.set("charter","true");
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(signal?.aborted) return "cancelled";
  signal?.addEventListener("abort",abort,{once:true});
  const timer=setTimeout(abort,timeoutMs);
  try {
    const response=await fetcher(target,{signal:controller.signal,credentials:"omit",redirect:"error",cache:"no-store"});
    if(signal?.aborted) return "cancelled";
    if(controller.signal.aborted) return "error";
    if(response.status===400) return "invalid";
    if(response.status===503) return "unavailable";
    if(!response.ok) return "error";
    if(response.status!==200 || response.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json") return "unsupported_response";
    let body;
    try { body=await response.json(); } catch { return signal?.aborted?"cancelled":controller.signal.aborted?"error":"unsupported_response"; }
    if(signal?.aborted) return "cancelled";
    if(controller.signal.aborted) return "error";
    return parseResults(body,query.service,query.returnDate!=null) ?? "unsupported_response";
  } catch {return signal?.aborted?"cancelled":"error";}
  finally {clearTimeout(timer);signal?.removeEventListener("abort",abort);}
}
