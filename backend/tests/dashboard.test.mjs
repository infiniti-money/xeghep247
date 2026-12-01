import test from 'node:test';import assert from 'node:assert/strict';import worker,{createWorker} from '../src/index.ts';
const id='10000000-0000-0000-0000-000000000001';
const p=(role='driver',isVerified=true)=>({verify:async()=>({id}),profile:async()=>({id,role,isVerified,fullName:'Người dùng'})});
const req=(q='')=>new Request('https://api.example/dashboard'+q,{headers:{Authorization:'Bearer abc.def.ghi'}});
const dto={version:1,role:'driver',metrics:{openTrips:0,activeTrips:2,pendingDocuments:1}};
test('dashboard tắt mặc định',async()=>assert.equal((await worker.fetch(req())).status,503));
test('chỉ actor và vai trò xác minh, không lộ số liệu ngoài vai trò',async()=>{const w=createWorker(p(),undefined,undefined,{summary:async(a,r)=>{assert.equal(a,id);assert.equal(r,'driver');return {...dto,metrics:{...dto.metrics,unverifiedUsers:999},secret:'private'}}});assert.deepEqual(await (await w.fetch(req())).json(),dto);assert.equal((await w.fetch(req('?role=admin'))).status,400);});
test('từ chối hồ sơ chưa xác minh, số liệu sai và nhầm vai trò',async()=>{const provider={summary:async()=>dto};assert.equal((await createWorker(p('driver',false),undefined,undefined,provider).fetch(req())).status,403);assert.equal((await createWorker(p('passenger'),undefined,undefined,provider).fetch(req())).status,503);assert.equal((await createWorker(p(),undefined,undefined,{summary:async()=>({...dto,metrics:{...dto.metrics,openTrips:-1}})}).fetch(req())).status,503);});
