import type {Command} from './commands.ts';
import type {CommandProvider,CommandResult} from './command-handler.ts';
export type SupabaseCommandEnv={SUPABASE_URL?:string;SUPABASE_SECRET_KEY?:string};
export function createSupabaseCommandProvider(env:SupabaseCommandEnv,fetcher:typeof fetch=fetch):CommandProvider|undefined {
 let base:URL;
 try {
  const u=new URL(env.SUPABASE_URL??'');
  if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/.test(u.hostname))||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return undefined;
  base=u;
 }catch{return undefined;}
 const key=env.SUPABASE_SECRET_KEY;
 if(!key||!/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return undefined;
 return {
  async execute(actorId:string,requestKey:string,command:Command):Promise<CommandResult>{
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(actorId)||!/^[A-Za-z0-9_-]{16,128}$/.test(requestKey))return {status:'forbidden'};
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
   try{
    const response=await fetcher(new URL('/rest/v1/rpc/execute_existing_command_v1',base),{
     method:'POST',headers:{apikey:key,'Content-Type':'application/json',Accept:'application/json'},
     body:JSON.stringify({p_actor:actorId,p_key:requestKey,p_command:command}),
     redirect:'error',cache:'no-store',signal:controller.signal
    });
    if(controller.signal.aborted||response.status===401||response.status===403)return {status:'forbidden'};
    if(response.status===409)return {status:'conflict'};
    if(response.status!==200||!response.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return {status:'unavailable'};
    const body:unknown=await response.json();
    if(!body||typeof body!=='object')return {status:'unavailable'};
    const result=body as {status?:unknown;id?:unknown};
    if(result.status==='conflict')return {status:'conflict'};
    if(result.status==='forbidden')return {status:'forbidden'};
    if(result.status!=='accepted'||typeof result.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result.id))return {status:'unavailable'};
    return {status:'accepted',id:result.id};
   }catch{return {status:'unavailable'};}finally{clearTimeout(timer);}
  }
 };
}
