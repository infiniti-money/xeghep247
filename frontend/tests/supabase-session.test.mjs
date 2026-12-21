import test from "node:test";
import assert from "node:assert/strict";
import {createSupabaseSessionProvider} from "../src/app/supabase-session.mjs";
const env={NEXT_PUBLIC_SUPABASE_URL:"https://test-project.supabase.co",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_test_only"};
const token="header.payload.signature";
test("Auth provider đóng khi thiếu hoặc sai URL và publishable key",()=>{
 for(const value of [{},{...env,NEXT_PUBLIC_SUPABASE_URL:"http://test-project.supabase.co"},{...env,NEXT_PUBLIC_SUPABASE_URL:"https://evil.example"},{...env,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"sb_secret_private"}])assert.equal(createSupabaseSessionProvider(value),undefined);
});
test("đăng nhập gọi Supabase Auth và chỉ trả access token trong bộ nhớ",async()=>{
 const provider=createSupabaseSessionProvider(env,async(url,options)=>{
  assert.equal(String(url),"https://test-project.supabase.co/auth/v1/token?grant_type=password");
  assert.equal(options.method,"POST");assert.equal(options.headers.apikey,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  assert.equal(options.credentials,"omit");assert.deepEqual(JSON.parse(options.body),{email:"user@example.com",password:"long-password"});
  return Response.json({access_token:token,refresh_token:"must-not-be-used"});
 });
 assert.equal(await provider.signIn(" user@example.com ","long-password"),token);
 assert.equal(provider.canRegister,false);
 assert.equal(await provider.register("user@example.com","long-password"),false);
});
test("không nhận response thiếu JWT, lỗi HTTP hoặc mạng",async()=>{
 const invalid=createSupabaseSessionProvider(env,async()=>Response.json({access_token:"not-a-jwt"}));
 assert.equal(await invalid.signIn("user@example.com","password"),null);
 const failed=createSupabaseSessionProvider(env,async()=>new Response(null,{status:400}));
 assert.equal(await failed.signIn("user@example.com","password"),null);
 const offline=createSupabaseSessionProvider(env,async()=>{throw Error("offline");});
 assert.equal(await offline.signIn("user@example.com","password"),null);
});
test("đăng xuất gửi bearer token và không lưu phiên vào storage",async()=>{
 let called=false;
 const provider=createSupabaseSessionProvider(env,async(url,options)=>{
  called=true;assert.equal(String(url),"https://test-project.supabase.co/auth/v1/logout");
  assert.equal(options.headers.Authorization,"Bearer "+token);return new Response(null,{status:204});
 });
 await provider.signOut(token);assert.equal(called,true);
 await provider.signOut("invalid");
});
