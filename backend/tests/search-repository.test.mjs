import test from 'node:test';
import assert from 'node:assert/strict';
import {lookupTrips} from '../src/search-repository.ts';
const q={service:'cargo',origin:'A',destination:'B',date:'2027-01-01',quantity:10,volume:1};
const env={SEARCH_ENABLED:'true',SUPABASE_URL:'https://test-project.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test_only'};
const row={id:'20000000-0000-0000-0000-000000000001',service:'cargo',departureTime:'2027-01-01T01:00:00Z',arrivalTime:'2027-01-01T03:00:00Z'};
test('mặc định tắt, thiếu cấu hình, URL lạ và khứ hồi không gọi mạng',async()=>{
 const never=()=>assert.fail('unexpected network');
 for(const e of [{},{...env,SEARCH_ENABLED:'false'},{...env,SUPABASE_URL:'https://evil.example'},{...env,SUPABASE_SECRET_KEY:'sb_publishable_test'}])assert.equal(await lookupTrips(q,e,never),null);
 assert.equal(await lookupTrips({...q,service:'tourism',returnDate:'2027-01-02'},env,never),null);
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
