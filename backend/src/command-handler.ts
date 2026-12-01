import {authenticate} from './auth.ts';
import type {Actor,IdentityProvider} from './auth.ts';
import {parseCommand} from './commands.ts';
import type {Command} from './commands.ts';
// Adapter phải kiểm tra chủ sở hữu, giá và sức chứa trong giao dịch; idempotency bền vững theo actor + key.
export type CommandResult={status:'accepted';id:string}|{status:'conflict'|'forbidden'|'unavailable'};
export type CommandProvider={execute(actorId:string,key:string,command:Command):Promise<CommandResult>};
const permitted=(a:Actor,c:Command)=>{
 if(!a.isVerified)return false;
 switch(c.kind){
 case 'cargo:create':case 'cargo:cancel':return a.role==='shipper';
 case 'cargo:confirm':case 'seat:confirm':return a.role==='shipper'&&c.kind==='cargo:confirm'||a.role==='passenger'&&c.kind==='seat:confirm'||a.role==='driver';
 case 'trip:create':return a.role==='driver';
 case 'seat:hold':case 'seat:cancel':return a.role==='passenger';
 default:return false;
 }
};
export async function handleCommand(request:Request,identity?:IdentityProvider,commands?:CommandProvider){
 const fail=(status:number,error:string)=>({status,body:{error}});
 if(!identity||!commands)return fail(503,'commands_not_configured');
 const auth=await authenticate(request,identity);
 if(auth.status!==200)return fail(auth.status,auth.error);
 const key=request.headers.get('Idempotency-Key')??'';
 if(!/^[A-Za-z0-9_-]{16,128}$/.test(key))return fail(400,'invalid_idempotency_key');
 if(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return fail(415,'invalid_content_type');
 // Giới hạn byte cả khi không có Content-Length. Không đọc hết dữ liệu quá lớn.
 const reader=request.body?.getReader();if(!reader)return fail(400,'invalid_command');
 const chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){void reader.cancel().catch(()=>{});return fail(413,'body_too_large');}chunks.push(value);}}catch{return fail(400,'invalid_command');}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 let command:Command|null;
 try{command=parseCommand(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));}catch{return fail(400,'invalid_command');}
 if(!command)return fail(400,'invalid_command');
 if(!permitted(auth.actor,command))return fail(403,'forbidden');
 // Không cho thao tác tạo mới với ngày đã qua. Kiểm tra lại tại database.
 if(command.kind==='trip:create'&&Date.parse(command.departureTime)<=Date.now()||command.kind==='cargo:create'&&Date.parse(command.pickupUntil)<=Date.now())return fail(400,'invalid_time');
 try{
  const result=await commands.execute(auth.actor.id,key,command);
  if(result?.status==='accepted'&&typeof result.id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result.id))return {status:200,body:{status:'accepted',id:result.id}};
  if(result?.status==='conflict')return fail(409,'command_conflict');
  if(result?.status==='forbidden')return fail(403,'forbidden');
  return fail(503,'command_unavailable');
 }catch{return fail(503,'command_unavailable');}
}
