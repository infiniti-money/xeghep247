import type {IdentityProvider,Actor,Role} from './auth.ts';
export type SupabaseIdentityEnv={SUPABASE_URL?:string;SUPABASE_SECRET_KEY?:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createSupabaseIdentityProvider(env:SupabaseIdentityEnv,fetcher:typeof fetch=fetch):IdentityProvider|undefined {
 let base:URL;
 try {
  const u=new URL(env.SUPABASE_URL??'');
  if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/.test(u.hostname))||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return undefined;
  base=u;
 } catch{return undefined;}
 const key=env.SUPABASE_SECRET_KEY;
 if(!key||!/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return undefined;
 const request=async(url:URL,token:string)=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
  try {
   const response=await fetcher(url,{method:'GET',headers:{apikey:key,Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',cache:'no-store',signal:controller.signal});
   if(controller.signal.aborted)throw new Error('supabase_timeout');
   return response;
  } finally {clearTimeout(timer);}
 };
 return {
  async verify(token) {
   if(typeof token!=='string'||token.length<20||token.length>8192)return null;
   const response=await request(new URL('/auth/v1/user',base),token);
   if(response.status===401||response.status===403)return null;
   if(response.status!==200||!response.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw new Error('supabase_auth_unavailable');
   const body:unknown=await response.json();
   if(!body||typeof body!=='object'||typeof (body as {id?:unknown}).id!=='string'||!uuid.test((body as {id:string}).id))return null;
   return {id:(body as {id:string}).id};
  },
  async profile(id,token) {
   if(!uuid.test(id)||typeof token!=='string'||token.length<20||token.length>8192)return null;
   const url=new URL('/rest/v1/users',base);
   url.searchParams.set('select','id,full_name,role,is_verified');
   url.searchParams.set('id','eq.'+id);
   const response=await request(url,token);
   // Token có thể bị thu hồi giữa bước /auth/v1/user và đọc hồ sơ; đây là danh tính không còn hợp lệ, không phải lỗi hệ thống.
   if(response.status===401||response.status===403)return null;
   if(response.status!==200||!/^application\\/json(?:\\s*;|$)/i.test(response.headers.get('content-type')??''))throw new Error('supabase_profile_unavailable');
   const body:unknown=await response.json();
   if(!Array.isArray(body)||body.length!==1)return null;
   const row=body[0] as {id?:unknown;full_name?:unknown;role?:unknown;is_verified?:unknown};
   if(row.id!==id||typeof row.full_name!=='string'||typeof row.is_verified!=='boolean'||!['shipper','passenger','driver','admin'].includes(String(row.role)))return null;
   return {id,fullName:row.full_name,role:row.role as Role,isVerified:row.is_verified} satisfies Actor;
  }
 };
}
