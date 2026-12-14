// Chỉ chấp nhận hợp đồng phiên bản 1; không đưa địa chỉ, tọa độ hoặc thông tin tài xế vào UI.
function parseResults(body, service) {
  if (!body || body.version !== 1 || !Array.isArray(body.trips) || body.trips.length > 100) return null;
  const ids = new Set(), trips = [];
  for (const item of body.trips) {
    if (!item || typeof item.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id) || ids.has(item.id.toLowerCase()) || item.service !== service) return null;
    const timestamp = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().replace(".000Z","Z") === value;
    if (!timestamp(item.departureTime) || !timestamp(item.arrivalTime) || Date.parse(item.arrivalTime) <= Date.parse(item.departureTime)) return null;
    ids.add(item.id.toLowerCase());
    trips.push({id:item.id, service:item.service, departureTime:item.departureTime, arrivalTime:item.arrivalTime});
  }
  return {status:"success", trips};
}
export async function searchTrips(base, query, {fetcher=fetch, timeoutMs=5000, signal}={}) {
  let url;
  try {
    url=new URL(base);
    if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/") return "unconfigured";
  } catch {return "unconfigured";}
  // Không bỏ qua điều kiện mà hợp đồng máy chủ hiện tại chưa hỗ trợ.
  if(query.service==="cargo" && (query.volume==null || query.volume==="")) return "invalid";
  if(query.service!=="cargo" && query.volume!=null) return "invalid";
  if(query.returnDate!=null && (query.service!=="tourism" || !query.returnDate)) return "invalid";
  const target=new URL("/trips/search",url);
  for(const key of ["service","origin","destination","date","quantity"]) target.searchParams.set(key,String(query[key]));
  for(const key of ["volume","returnDate"]) if(query[key]!=null) target.searchParams.set(key,String(query[key]));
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
    if(response.status!==200 || !(response.headers.get("content-type")?.split(";")[0].trim().toLowerCase()==="application/json")) return "unsupported_response";
    let body;
    try { body=await response.json(); } catch { return signal?.aborted?"cancelled":controller.signal.aborted?"error":"unsupported_response"; }
    if(signal?.aborted) return "cancelled";
    if(controller.signal.aborted) return "error";
    return parseResults(body,query.service) ?? "unsupported_response";
  } catch {return signal?.aborted?"cancelled":"error";}
  finally {clearTimeout(timer);signal?.removeEventListener("abort",abort);}
}
