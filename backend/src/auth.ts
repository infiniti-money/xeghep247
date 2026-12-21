// Nhà cung cấp phải xác minh token ở máy chủ, rồi đọc vai trò từ kho hồ sơ tin cậy.
// Không dùng metadata người dùng, role hoặc actor gửi từ trình duyệt.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type Role='shipper'|'passenger'|'driver'|'admin';
export type Actor={id:string;role:Role;isVerified:boolean;fullName:string};
export type IdentityProvider={
 verify(token:string):Promise<{id:string}|null>;
 profile(id:string,token?:string):Promise<Actor|null>;
};
export type IdentityResult={status:200;actor:Actor}|{status:401|403|503;error:string};
export async function authenticate(request:Request,provider?:IdentityProvider):Promise<IdentityResult>{
 if(!provider)return {status:503,error:'auth_not_configured'};
 const token=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(request.headers.get('Authorization')??'')?.[1];
 if(!token||token.length>8192)return {status:401,error:'unauthorized'};
 try{
  const identity=await provider.verify(token);
  if(!identity||typeof identity.id!=='string'||!uuid.test(identity.id))return {status:401,error:'unauthorized'};
  const profile=await provider.profile(identity.id,token);
  if(!profile||profile.id!==identity.id||!['shipper','passenger','driver','admin'].includes(profile.role)||typeof profile.isVerified!=='boolean'||typeof profile.fullName!=='string'||profile.fullName.trim().length<1||profile.fullName.length>120)return {status:403,error:'profile_unavailable'};
  return {status:200,actor:{id:identity.id,role:profile.role,isVerified:profile.isVerified,fullName:profile.fullName}};
 }catch{return {status:503,error:'auth_unavailable'};}
}
// Các quyền này chỉ là điều kiện cần. RPC nghiệp vụ vẫn phải kiểm tra chủ sở hữu và trạng thái.
export type Action='cargo:create'|'cargo:confirm'|'passenger:book'|'tourism:book'|'trip:create'|'admin:review';
export function mayPerform(actor:Actor,action:Action):boolean{
 if(!actor.isVerified)return false;
 switch(action){
 case 'cargo:create':return actor.role==='shipper';
 case 'cargo:confirm':return actor.role==='shipper'||actor.role==='driver';
 case 'passenger:book':case 'tourism:book':return actor.role==='passenger';
 case 'trip:create':return actor.role==='driver';
 case 'admin:review':return actor.role==='admin';
 default:return false;
 }
}
