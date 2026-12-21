const tokenOk=t=>typeof t==="string"&&t.length<=8192&&/^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$/.test(t);
export function createSupabaseSessionProvider(env,fetcher=fetch){
 let base;
 try{
  const u=new URL(env.NEXT_PUBLIC_SUPABASE_URL??"");
  if(u.protocol!=="https:"||!(/^[a-z0-9-]+\\.supabase\\.co$/.test(u.hostname))||u.username||u.password||u.port||u.pathname!=="/"||u.search||u.hash)return undefined;
  base=u;
 }catch{return undefined;}
 const key=env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(typeof key!=="string"||key.length>4096||!(/^(sb_publishable_[A-Za-z0-9_-]+|[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+)$/).test(key))return undefined;
 const request=async(path,body,token)=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{
   const headers={apikey:key,"Content-Type":"application/json",Accept:"application/json"};
   if(token)headers.Authorization="Bearer "+token;
   return await fetcher(new URL(path,base),{method:"POST",headers,body:JSON.stringify(body??{}),credentials:"omit",redirect:"error",cache:"no-store",signal:controller.signal});
  }finally{clearTimeout(timer);}
 };
 return {
  canRegister:false,
  async signIn(email,password){
   if(typeof email!=="string"||typeof password!=="string"||!email.trim()||!password)return null;
   try{
    const response=await request("/auth/v1/token?grant_type=password",{email:email.trim(),password});
    if(response.status!==200||!/^application\\/json(?:\\s*;|$)/i.test(response.headers.get("content-type")??""))return null;
    const body=await response.json();return tokenOk(body?.access_token)?body.access_token:null;
   }catch{return null;}
  },
  async register(){return false;},
  async signOut(token){
   if(!tokenOk(token))return;
   const response=await request("/auth/v1/logout",{},token);
   if(response.status!==200&&response.status!==204)throw new Error("supabase_signout_unavailable");
  }
 };
}
