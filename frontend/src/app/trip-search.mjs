export async function searchTrips(base, query, {fetcher=fetch, timeoutMs=5000, signal}={}) {
  let url;
  try {
    url=new URL(base);
    if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/") return "unconfigured";
  } catch {return "unconfigured";}
  // Do not silently discard constraints the current server contract cannot enforce.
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
    if(response.status===400) return "invalid";
    if(response.status===503) return "unavailable";
    if(!response.ok) return "error";
    // No agreed result schema yet: never treat arbitrary 200 as a real trip or empty inventory.
    return "unsupported_response";
  } catch {return signal?.aborted?"cancelled":"error";}
  finally {clearTimeout(timer);signal?.removeEventListener("abort",abort);}
}
