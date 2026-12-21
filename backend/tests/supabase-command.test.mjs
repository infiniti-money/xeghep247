import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseCommandProvider} from '../src/supabase-command.ts';
const env={SUPABASE_URL:'https://test-project.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test_only'};
const actor='00000000-0000-0000-0000-000000000001';
const command={kind:'seat:hold',bookingId:'30000000-0000-0000-0000-000000000001',seatCodes:['A1']};
test('mặc định đóng khi thiếu hoặc sai cấu hình',()=>{
 for(const e of [{},{...env,SUPABASE_URL:'http://test-project.supabase.co'},{...env,SUPABASE_SECRET_KEY:'sb_publishable_x'}])assert.equal(createSupabaseCommandProvider(e),undefined);
});
test('gọi RPC idempotent với actor đã xác minh và command schema',async()=>{
 const provider=createSupabaseCommandProvider(env,async(url,options)=>{
  assert.equal(String(url),'https://test-project.supabase.co/rest/v1/rpc/execute_existing_command_v1');
  assert.equal(options.method,'POST');assert.equal(options.headers.apikey,env.SUPABASE_SECRET_KEY);
  assert.equal(options.redirect,'error');
  assert.deepEqual(JSON.parse(options.body),{p_actor:actor,p_key:'idempotency_key_0001',p_command:command});
  return Response.json({status:'accepted',id:command.bookingId});
 });
 assert.deepEqual(await provider.execute(actor,'idempotency_key_0001',command),{status:'accepted',id:command.bookingId});
});
test('không tin response ngoài hợp đồng và phân loại conflict/forbidden',async()=>{
 const make=body=>createSupabaseCommandProvider(env,async()=>Response.json(body));
 assert.deepEqual(await make({status:'conflict'}).execute(actor,'idempotency_key_0001',command),{status:'conflict'});
 assert.deepEqual(await make({status:'forbidden'}).execute(actor,'idempotency_key_0001',command),{status:'forbidden'});
 assert.deepEqual(await make({status:'accepted',id:'not-a-uuid'}).execute(actor,'idempotency_key_0001',command),{status:'unavailable'});
 assert.deepEqual(await make({status:'accepted',id:command.bookingId,phone:'private'}).execute(actor,'idempotency_key_0001',command),{status:'accepted',id:command.bookingId});
});
test('lỗi HTTP, mạng và actor/key sai không được nhận thành công',async()=>{
 const provider=createSupabaseCommandProvider(env,async()=>new Response(null,{status:503}));
 assert.deepEqual(await provider.execute(actor,'idempotency_key_0001',command),{status:'unavailable'});
 assert.deepEqual(await createSupabaseCommandProvider(env,async()=>{throw Error('network')}).execute(actor,'idempotency_key_0001',command),{status:'unavailable'});
 assert.deepEqual(await provider.execute('bad','idempotency_key_0001',command),{status:'forbidden'});
 assert.deepEqual(await provider.execute(actor,'bad',command),{status:'forbidden'});
});
