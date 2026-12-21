import test from 'node:test';
import assert from 'node:assert/strict';
import {lookupTrips,decodeSearchResults} from '../src/search-repository.ts';
const q={service:'cargo',origin:'A',destination:'B',date:'2027-01-01',quantity:10,volume:1};
const env={SEARCH_ENABLED:'true',SUPABASE_URL:'https://test-project.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test_only'};
const row={id:'20000000-0000-0000-0000-000000000001',service:'cargo',departureTime:'2027-01-01T01:00:00Z',arrivalTime:'2027-01-01T03:00:00Z'};
test('mặc định tắt, thiếu cấu hình, URL lạ và khứ hồi không gọi mạng',async()=>{
 const never=()=>assert.fail('unexpected network');
 for(const e of [{},{...env,SEARCH_ENABLED:'false'},{...env,SUPABASE_URL:'https://evil.example'},{...env,SUPABASE_SECRET_KEY:'sb_publishable_test'}])assert.equal(await lookupTrips(q,e,never),null);
 assert.equal(await lookupTrips({...q,service:'tourism',returnDate:'2027-01-02'},{...env,SEARCH_ENABLED:'false'},never),null);
});
test('truyền điều kiện đầy đủ và chỉ trả DTO công khai',async()=>{
 const got=await lookupTrips(q,env,async(url,opts)=>{
  assert.equal(url.href,'https://test-project.supabase.co/rest/v1/rpc/search_trips_v1');
  assert.equal(opts.headers.apikey,env.SUPABASE_SECRET_KEY);assert.equal(opts.redirect,'error');
  assert.deepEqual(JSON.parse(opts.body),{p_service:'cargo',p_origin:'A',p_destination:'B',p_date:'2027-01-01',p_quantity:10,p_volume:1});
  return Response.json({version:1,trips:[{...row,phone:'private',route_polyline:'private'}]});
 });
 assert.deepEqual(got,{version:1,trips:[row]});
});
test('lỗi RPC không biến thành danh sách rỗng',async()=>{
 for(const fetcher of [async()=>new Response(null,{status:403}),async()=>Response.json({version:2,trips:[]}),async()=>Response.json({version:1,trips:[{...row,service:'passenger'}]}),async()=>{throw Error('network')}])assert.equal(await lookupTrips(q,env,fetcher),null);
 assert.deepEqual(await lookupTrips(q,env,async()=>Response.json({version:1,trips:[]})),{version:1,trips:[]});
});

test('tìm du lịch khứ hồi gọi RPC riêng và kiểm tra cả hai chuyến',async()=>{
 const query={service:'tourism',origin:'Hà Nội',destination:'Huế',date:'2027-01-01',returnDate:'2027-01-03',quantity:2,charter:true};
 const outbound={id:'20000000-0000-0000-0000-000000000011',service:'tourism',departureTime:'2027-01-01T01:00:00Z',arrivalTime:'2027-01-01T03:00:00Z',vehicleType:'limousine',stops:[{index:0,name:'Hà Nội'},{index:1,name:'Ninh Bình'}]};
 const back={id:'20000000-0000-0000-0000-000000000012',service:'tourism',departureTime:'2027-01-03T01:00:00Z',arrivalTime:'2027-01-03T03:00:00Z',vehicleType:'limousine',stops:[{index:0,name:'Huế'},{index:1,name:'Hà Nội'}]};
 const calls=[];const payload={version:1,trips:[{...outbound,returnTrip:back,phone:'private'}]};
 assert.deepEqual(decodeSearchResults(payload,'tourism',true),{version:1,trips:[{...outbound,returnTrip:back}]});
 const got=await lookupTrips(query,env,async(url,opts)=>{calls.push({url:String(url),body:JSON.parse(opts.body)});return Response.json(payload);});
 assert.equal(new URL(calls[0].url).pathname,'/rest/v1/rpc/search_tourism_roundtrip_v1');
 assert.deepEqual(calls[0].body,{p_origin:'Hà Nội',p_destination:'Huế',p_date:'2027-01-01',p_return_date:'2027-01-03',p_quantity:2,p_charter:true});
 assert.deepEqual(got,{version:1,trips:[{...outbound,returnTrip:back}]});
});
test('không chấp nhận khứ hồi thiếu xe về, trùng ID hoặc về trước khi đến',async()=>{
 const query={service:'tourism',origin:'A',destination:'B',date:'2027-01-01',returnDate:'2027-01-02',quantity:1};
 const out={id:'20000000-0000-0000-0000-000000000021',service:'tourism',departureTime:'2027-01-01T01:00:00Z',arrivalTime:'2027-01-01T02:00:00Z',vehicleType:'van',stops:[]};
 for(const back of [null,{...out},{...out,id:'20000000-0000-0000-0000-000000000022',departureTime:'2027-01-01T01:00:00Z'}]){
  assert.equal(await lookupTrips(query,env,async()=>Response.json({version:1,trips:[{...out,returnTrip:back}]})),null);
 }
});

test('tìm du lịch khứ hồi gọi RPC riêng và kiểm tra cả hai chuyến',async()=>{
 const query={service:'tourism',origin:'Hà Nội',destination:'Huế',date:'2027-01-01',returnDate:'2027-01-03',quantity:2,charter:true};
 const outbound={id:'20000000-0000-0000-0000-000000000011',service:'tourism',departureTime:'2027-01-01T01:00:00Z',arrivalTime:'2027-01-01T03:00:00Z',vehicleType:'limousine',stops:[{index:0,name:'Hà Nội'},{index:1,name:'Ninh Bình'}]};
 const back={id:'20000000-0000-0000-0000-000000000012',service:'tourism',departureTime:'2027-01-03T01:00:00Z',arrivalTime:'2027-01-03T03:00:00Z',vehicleType:'limousine',stops:[{index:0,name:'Huế'},{index:1,name:'Hà Nội'}]};
 const got=await lookupTrips(query,env,async(url,opts)=>{
  assert.equal(url.pathname,'/rest/v1/rpc/search_tourism_roundtrip_v1');
  assert.deepEqual(JSON.parse(opts.body),{p_origin:'Hà Nội',p_destination:'Huế',p_date:'2027-01-01',p_return_date:'2027-01-03',p_quantity:2,p_charter:true});
  return Response.json({version:1,trips:[{...outbound,returnTrip:back,phone:'private'}]});
 });
 assert.deepEqual(got,{version:1,trips:[{...outbound,returnTrip:back}]});
});
test('không chấp nhận khứ hồi thiếu chiều về, trùng ID hoặc về trước khi đến',async()=>{
 const query={service:'tourism',origin:'A',destination:'B',date:'2027-01-01',returnDate:'2027-01-02',quantity:1};
 const out={id:'20000000-0000-0000-0000-000000000021',service:'tourism',departureTime:'2027-01-01T01:00:00Z',arrivalTime:'2027-01-01T02:00:00Z',vehicleType:'van',stops:[]};
 for(const back of [null,{...out},{...out,id:'20000000-0000-0000-0000-000000000022',departureTime:'2027-01-01T01:00:00Z'}])assert.equal(await lookupTrips(query,env,async()=>Response.json({version:1,trips:[{...out,returnTrip:back}]})),null);
});
