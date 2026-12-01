import type {CommandProvider,CommandResult} from './command-handler.ts';
import type {Command} from './commands.ts';
type Env={COMMANDS_ENABLED?:string;SUPABASE_URL?:string;SUPABASE_SECRET_KEY?:string};
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
// Chỉ chuẩn bị adapter máy chủ. Không gắn vào Worker mặc định trước nghiệm thu SQL và Auth.
export function createCommandRepository(env:Env,fetcher:typeof fetch=fetch):CommandProvider|undefined{
 if(env.COMMANDS_ENABLED!=='true')return undefined;
 const secret=env.SUPABASE_SECRET_KEY;
 if(!secret||!/^sb_secret_[A-Za-z0-9_-]+$/.test(secret))return undefined;
 let target:URL;
 try{const u=new URL(env.SUPABASE_URL??'');if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/).test(u.hostname)||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return undefined;target=new URL('/rest/v1/rpc/execute_existing_command_v1',u);}catch{return undefined;}
 return {async execute(actorId:string,key:string,command:Command):Promise<CommandResult>{
  const unavailable={status:'unavailable'} as const;
  // Không gửi lệnh tạo mới hoặc du lịch khứ hồi chưa có RPC riêng.
  if(command.kind==='cargo:create'||command.kind==='trip:create'||!uuid(actorId)||!(/^[A-Za-z0-9_-]{16,128}$/).test(key))return unavailable;
  const id='matchId' in command?command.matchId:command.bookingId;
  if(!uuid(id))return unavailable;
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),5000);
  try{
   const res=await fetcher(target,{method:'POST',headers:{apikey:secret,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_actor:actorId,p_key:key,p_command:command}),redirect:'error',cache:'no-store',signal:c.signal});
   if(res.status===401||res.status===403)return {status:'forbidden'};
   if(res.status===409)return {status:'conflict'};
   if(res.status!==200||!res.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return unavailable;
   const body=await res.json();if(c.signal.aborted)return unavailable;
   if(body?.status==='conflict')return {status:'conflict'};
   if(body?.status==='accepted'&&uuid(body.id)&&body.id.toLowerCase()===id.toLowerCase())return {status:'accepted',id:body.id};
   return unavailable;
  }catch{return unavailable;}finally{clearTimeout(timer);}
 }};
}
