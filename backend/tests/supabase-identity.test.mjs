import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseIdentityProvider} from '../src/supabase-identity.ts';
const id='00000000-0000-0000-0000-000000000001';
const env={SUPABASE_URL:'https://test-project.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test_only'};
test('không tạo provider nếu thiếu hoặc sai secret/URL',()=>{
 for(const value of [{},{...env,SUPABASE_URL:'https://evil.example'},{...env,SUPABASE_URL:'http://test-project.supabase.co'},{...env,SUPABASE_SECRET_KEY:'sb_publishable_test'}])assert.equal(createSupabaseIdentityProvider(value),undefined);
});
test('xác minh token qua Supabase Auth và đọc role từ hồ sơ DB tin cậy',async()=>{
 const calls=[];
 const provider=createSupabaseIdentityProvider(env,async(url,options)=>{
  calls.push({url:String(url),options});
  if(String(url).includes('/auth/v1/user'))return Response.json({id});
  return Response.json([{id,full_name:'Người dùng',role:'passenger',is_verified:true,phone:'private'}]);
 });
 assert.ok(provider);
 const identity=await provider.verify('header.payload.signature-long-enough');
 assert.deepEqual(identity,{id});
 const profile=await provider.profile(id,'header.payload.signature-long-enough');
 assert.deepEqual(profile,{id,fullName:'Người dùng',role:'passenger',isVerified:true});
 assert.equal(calls[0].url,'https://test-project.supabase.co/auth/v1/user');
 assert.equal(calls[0].options.headers.Authorization,'Bearer header.payload.signature-long-enough');
 assert.equal(calls[1].options.headers.Authorization,'Bearer header.payload.signature-long-enough');
 assert.equal(new URL(calls[1].url).searchParams.get('select'),'id,full_name,role,is_verified');
 assert.equal(calls[1].url.includes('phone'),false);
});
test('token sai, profile thiếu/trùng và payload sai không được xác thực',async()=>{
 const provider=createSupabaseIdentityProvider(env,async url=>String(url).includes('/auth/v1/user')?new Response(null,{status:401}):Response.json([]));
 assert.equal(await provider.verify('header.payload.signature-long-enough'),null);
 assert.equal(await provider.profile(id,'header.payload.signature-long-enough'),null);
 const duplicate=createSupabaseIdentityProvider(env,async url=>String(url).includes('/auth/v1/user')?Response.json({id}):Response.json([{id,full_name:'A',role:'admin',is_verified:true},{id,full_name:'B',role:'driver',is_verified:true}]));
 assert.equal(await duplicate.profile(id,'header.payload.signature-long-enough'),null);
});
test('lỗi mạng được đẩy lên authenticate để trả 503, không giả thành 401',async()=>{
 const provider=createSupabaseIdentityProvider(env,async()=>{throw Error('network')});
 await assert.rejects(provider.verify('header.payload.signature-long-enough'));
});

test('token bị thu hồi sau bước xác minh trả về không có hồ sơ',async()=>{
 const provider=createSupabaseIdentityProvider(env,async()=>new Response(JSON.stringify({message:'revoked'}),{status:401,headers:{'content-type':'application/json'}}));
 assert.equal(await provider.profile(id,'header.payload.signature-long-enough'),null);
});
test('403 từ RLS không được biến thành lỗi máy chủ hoặc actor',async()=>{
 const provider=createSupabaseIdentityProvider(env,async()=>new Response(null,{status:403}));
 assert.equal(await provider.profile(id,'header.payload.signature-long-enough'),null);
});
test('content type giả mạo không được parse thành hồ sơ',async()=>{
 const provider=createSupabaseIdentityProvider(env,async()=>new Response('[{"id":"00000000-0000-0000-0000-000000000001","full_name":"A","role":"admin","is_verified":true}]',{status:200,headers:{'content-type':'application/jsonp'}}));
 await assert.rejects(provider.profile(id,'header.payload.signature-long-enough'));
});
