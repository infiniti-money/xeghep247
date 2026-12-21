import test from "node:test";
import assert from "node:assert/strict";
import {createSupabaseDetailProvider,createSupabaseDashboardProvider} from "../src/supabase-read.ts";
import {createWorker} from "../src/index.ts";
const env={SUPABASE_URL:"https://test-project.supabase.co",SUPABASE_SECRET_KEY:"sb_secret_test_only"};
const id="10000000-0000-0000-0000-000000000001";
const detail={version:1,id,service:"tourism",stops:[{index:0,place:"A",eta:"2027-01-01T01:00:00Z"},{index:2,place:"B",eta:"2027-01-01T02:00:00Z"}]};
test("provider đọc Supabase đóng khi thiếu hoặc sai cấu hình",()=>{
 for(const value of [{},{...env,SUPABASE_URL:"http://test-project.supabase.co"},{...env,SUPABASE_URL:"https://evil.example"},{...env,SUPABASE_SECRET_KEY:"sb_publishable_test"}]){
  assert.equal(createSupabaseDetailProvider(value),undefined);
  assert.equal(createSupabaseDashboardProvider(value),undefined);
 }
});
test("chi tiết chuyến gọi RPC và giữ DTO công khai",async()=>{
 const provider=createSupabaseDetailProvider(env,async(url,options)=>{
  assert.equal(String(url),"https://test-project.supabase.co/rest/v1/rpc/trip_detail_v1");
  assert.equal(options.method,"POST");assert.equal(options.headers.apikey,env.SUPABASE_SECRET_KEY);
  assert.equal(options.redirect,"error");assert.deepEqual(JSON.parse(options.body),{p_trip:id});
  return Response.json(detail);
 });
 assert.deepEqual(await provider.detail(id),detail);
 assert.equal(await provider.detail("bad"),null);
});
test("ghế theo đoạn chuyển từ hàng RPC thành DTO v1, kể cả danh sách rỗng",async()=>{
 const calls=[];
 const provider=createSupabaseDetailProvider(env,async(url,options)=>{
  calls.push({url:String(url),body:JSON.parse(options.body)});
  return Response.json([{seat_code:"A1",row_number:1,column_number:2,available:false}]);
 });
 assert.deepEqual(await provider.seats(id,0,2),{version:1,id,from:0,to:2,seats:[{code:"A1",row:1,column:2,available:false}]});
 assert.deepEqual(calls[0].body,{p_trip:id,p_from:0,p_to:2});
 const empty=createSupabaseDetailProvider(env,async()=>Response.json([]));
 assert.deepEqual(await empty.seats(id,0,2),{version:1,id,from:0,to:2,seats:[]});
 assert.equal(await provider.seats(id,2,0),null);
});
test("từ chối hàng ghế sai kiểu, HTTP lỗi và payload không phải mảng",async()=>{
 const malformed=createSupabaseDetailProvider(env,async()=>Response.json([{seat_code:"A1",row_number:"1",column_number:1,available:true}]));
 assert.equal(await malformed.seats(id,0,2),null);
 const failed=createSupabaseDetailProvider(env,async()=>new Response(null,{status:503}));
 assert.equal(await failed.detail(id),null);
 const wrongType=createSupabaseDetailProvider(env,async()=>new Response("[]",{status:200,headers:{"content-type":"application/jsonp"}}));
 assert.equal(await wrongType.seats(id,0,2),null);
});
test("dashboard summary gọi RPC với actor và role từ auth đã xác minh",async()=>{
 const dto={version:1,role:"driver",metrics:{openTrips:0,activeTrips:2,pendingDocuments:1}};
 const provider=createSupabaseDashboardProvider(env,async(url,options)=>{
  assert.equal(String(url),"https://test-project.supabase.co/rest/v1/rpc/dashboard_summary_v1");
  assert.deepEqual(JSON.parse(options.body),{p_actor:id,p_role:"driver"});
  assert.equal(options.headers.apikey,env.SUPABASE_SECRET_KEY);
  return Response.json(dto);
 });
 assert.deepEqual(await provider.summary(id,"driver"),dto);
 assert.equal(await provider.summary("bad","driver"),null);
});
test("lỗi RPC và timeout fail-closed",async()=>{
 const failed=createSupabaseDashboardProvider(env,async()=>{throw Error("network");});
 assert.equal(await failed.summary(id,"driver"),null);
 const timeout=createSupabaseDetailProvider(env,async(_url,options)=>new Promise((resolve,reject)=>{
  options.signal.addEventListener("abort",()=>reject(Error("aborted")),{once:true});
 }));
 assert.equal(await timeout.detail(id),null);
});

test("Worker mặc định nối read provider khi env đã cấu hình",async()=>{
 const original=globalThis.fetch;
 const calls=[];
 globalThis.fetch=async(url,options={})=>{
  const target=String(url);calls.push(target);
  if(target.endsWith("/rest/v1/rpc/trip_detail_v1"))return Response.json(detail);
  if(target.endsWith("/rest/v1/rpc/available_trip_seats_v1"))return Response.json([{seat_code:"A1",row_number:1,column_number:1,available:true}]);
  if(target.endsWith("/auth/v1/user"))return Response.json({id});
  if(target.includes("/rest/v1/users?"))return Response.json([{id,full_name:"Tài xế",role:"driver",is_verified:true}]);
  if(target.endsWith("/rest/v1/rpc/dashboard_summary_v1"))return Response.json({version:1,role:"driver",metrics:{openTrips:0,activeTrips:0,pendingDocuments:0}});
  return new Response(null,{status:404});
 };
 try{
  const worker=createWorker();
  const config={...env,ALLOWED_ORIGINS:""};
  const trip=await worker.fetch(new Request("https://api.example/trips/detail?id="+id),config);
  assert.deepEqual(await trip.json(),detail);
  const seats=await worker.fetch(new Request("https://api.example/trips/seats?id="+id+"&from=0&to=2"),env);
  assert.deepEqual(await seats.json(),{version:1,id,from:0,to:2,seats:[{code:"A1",row:1,column:1,available:true}]});
  const dashboard=await worker.fetch(new Request("https://api.example/dashboard",{headers:{Authorization:"Bearer header.payload.signature-long-enough"}}),env);
  assert.deepEqual(await dashboard.json(),{version:1,role:"driver",metrics:{openTrips:0,activeTrips:0,pendingDocuments:0}});
  for(const endpoint of ["/rest/v1/rpc/trip_detail_v1","/rest/v1/rpc/available_trip_seats_v1","/auth/v1/user","/rest/v1/users?","/rest/v1/rpc/dashboard_summary_v1"])assert.ok(calls.some(url=>url.includes(endpoint)),endpoint);
 }finally{globalThis.fetch=original;}
});
