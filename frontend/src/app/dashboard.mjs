const keys={
 passenger:["pendingBookings","confirmedBookings","completedBookings"],
 shipper:["pendingOrders","matchedOrders","deliveredOrders"],
 driver:["openTrips","activeTrips","pendingDocuments"],
 admin:["pendingDocuments","unverifiedUsers","openTrips"]
};
export function decodeDashboard(data,role){
 if(!Object.hasOwn(keys,role)||!data||data.version!==1||data.role!==role||!data.metrics||typeof data.metrics!=="object")return null;
 const metrics={};for(const k of keys[role]){
  const v=data.metrics[k];if(!Number.isSafeInteger(v)||v<0)return null;metrics[k]=v;
 }
 return {version:1,role,metrics};
}

export async function loadDashboard(base,token,role,{fetcher=fetch,signal}={}){
 let url;try{url=new URL(base);if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash||typeof token!=="string"||token.length>8192||!(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/).test(token))return null;url=new URL("/dashboard",url);}catch{return null;}
 const c=new AbortController(),abort=()=>c.abort();if(signal?.aborted)return null;
 signal?.addEventListener("abort",abort,{once:true});const timer=setTimeout(abort,5000);
 try{const r=await fetcher(url,{headers:{Authorization:"Bearer "+token},credentials:"omit",cache:"no-store",redirect:"error",signal:c.signal});if(r.status!==200||!r.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return null;const body=await r.json();return c.signal.aborted?null:decodeDashboard(body,role);}catch{return null;}finally{clearTimeout(timer);signal?.removeEventListener("abort",abort);}
}
