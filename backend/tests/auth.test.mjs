import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{createWorker} from '../src/index.ts';
import {mayPerform} from '../src/auth.ts';
const id='00000000-0000-0000-0000-000000000001';
const actor={id,fullName:'Người dùng',role:'passenger',isVerified:true};
const request=(authorization='Bearer abc.def.ghi',extra={})=>new Request('https://api.example/profile',{headers:{Authorization:authorization,...extra}});
const provider={verify:async()=>({id}),profile:async()=>({...actor,phone:'private',user_metadata:{role:'admin'}})};
test('không cấu hình thì đóng an toàn',async()=>{assert.equal((await worker.fetch(request())).status,503);});
test('chỉ đọc hồ sơ từ danh tính xác minh, không tin header vai trò',async()=>{
 const r=await createWorker(provider).fetch(request('Bearer abc.def.ghi',{'X-Role':'admin'}));
 assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.deepEqual(await r.json(),{profile:actor});
});
test('token sai, hồ sơ khác chủ và lỗi nhà cung cấp',async()=>{
 const w=createWorker(provider);
 for(const token of ['','Basic abc','Bearer abc','Bearer abc.def.ghi extra'])assert.equal((await w.fetch(request(token))).status,401);
 assert.equal((await createWorker({...provider,verify:async()=>null}).fetch(request())).status,401);
 assert.equal((await createWorker({...provider,profile:async()=>({...actor,id:'different'})}).fetch(request())).status,403);
 assert.equal((await createWorker({...provider,verify:async()=>{throw Error('secret')}}).fetch(request())).status,503);
});
test('phân quyền từ hồ sơ, chưa xác minh thì không có quyền giao dịch',()=>{
 assert.equal(mayPerform(actor,'tourism:book'),true);assert.equal(mayPerform(actor,'admin:review'),false);assert.equal(mayPerform(actor,'cargo:create'),false);
 assert.equal(mayPerform({...actor,isVerified:false},'passenger:book'),false);
 assert.equal(mayPerform({...actor,role:'driver'},'trip:create'),true);
 assert.equal(mayPerform({...actor,role:'admin'},'admin:review'),true);
 assert.equal(mayPerform({...actor,role:'admin'},'trip:create'),false);
});
test('preflight chỉ cấp Authorization cho profile và nguồn chính xác',async()=>{
 const env={ALLOWED_ORIGINS:'https://app.example'};
 const pre=(path,headers,origin='https://app.example')=>new Request('https://api.example'+path,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':headers}});
 const ok=await worker.fetch(pre('/profile','authorization'),env);assert.equal(ok.status,204);assert.equal(ok.headers.get('Access-Control-Allow-Headers'),'Authorization');
 assert.equal((await worker.fetch(pre('/trips/search','authorization'),env)).status,400);
 assert.equal((await worker.fetch(pre('/profile','authorization,x-role'),env)).status,400);
 assert.equal((await worker.fetch(pre('/profile','authorization','https://evil.example'),env)).status,403);
});
