// Không lưu mật khẩu/token trong localStorage, cookie hoặc URL; chỉ dùng phiên trong bộ nhớ.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenOk=t=>typeof t==="string"&&t.length<=8192&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t);
export function decodeProfile(value){
 const p=value?.profile;
 if(!p||typeof p.id!=="string"||!uuid.test(p.id)||!["passenger","shipper","driver","admin"].includes(p.role)||typeof p.isVerified!=="boolean"||typeof p.fullName!=="string"||!p.fullName.trim()||p.fullName.length>120)return null;
 return {id:p.id,role:p.role,isVerified:p.isVerified,fullName:p.fullName};
}
export function validateCredentials(email,password,registration=false){
 return typeof email==="string"&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())&&typeof password==="string"&&password.length<=(128)&&password.length>=(registration?12:1);
}
export async function loadProfile(base,token,{fetcher=fetch,signal}={}){
 let url;try{url=new URL(base);if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash||!tokenOk(token))return null;url=new URL("/profile",url);}catch{return null;}
 const c=new AbortController(),abort=()=>c.abort();if(signal?.aborted)return null;
 signal?.addEventListener("abort",abort,{once:true});const timer=setTimeout(abort,5000);
 try{const r=await fetcher(url,{headers:{Authorization:"Bearer "+token},signal:c.signal,credentials:"omit",redirect:"error",cache:"no-store"});if(r.status!==200||!r.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return null;const body=await r.json();return c.signal.aborted?null:decodeProfile(body);}catch{return null;}finally{clearTimeout(timer);signal?.removeEventListener("abort",abort);}
}
export async function signInAccount(provider,base,email,password,options={}){
 if(!provider)return {status:"unconfigured"};
 if(!validateCredentials(email,password))return {status:"invalid"};
 let token;
 try{
  token=await provider.signIn(email.trim(),password);
  if(!tokenOk(token))return {status:"denied"};
  const profile=await loadProfile(base,token,options);
  if(!profile){try{await provider.signOut(token);}catch{}return {status:"denied"};}
  return {status:"success",token,profile};
 }catch{if(tokenOk(token)){try{await provider.signOut(token);}catch{}}return {status:"error"};}
}
export async function registerAccount(provider,email,password){
 if(!provider)return "unconfigured";
 if(!validateCredentials(email,password,true))return "invalid";
 try{return await provider.register(email.trim(),password)===true?"pending":"error";}catch{return "error";}
}
export function dashboardFor(profile){
 if(!profile?.isVerified)return [];
 switch(profile.role){
 case "passenger":return ["Tìm chuyến","Lịch sử đặt ghế"];
 case "shipper":return ["Đăng hàng","Quản lý đơn hàng"];
 case "driver":return ["Đăng chuyến","Quản lý chuyến","Quản lý xe và giấy tờ"];
 case "admin":return ["Rà soát tài xế và giấy tờ","Kiểm tra chuyến","Nhật ký quản trị"];
 default:return [];
 }
}
