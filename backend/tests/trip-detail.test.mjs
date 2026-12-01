import test from 'node:test';import assert from 'node:assert/strict';import worker,{createWorker} from '../src/index.ts';
const id='10000000-0000-0000-0000-000000000001';
const detail={version:1,id,service:'tourism',stops:[{index:0,place:'A',eta:'2027-01-01T01:00:00Z'},{index:2,place:'B',eta:'2027-01-01T02:00:00Z'}]};
const inv={version:1,id,from:0,to:2,seats:[{code:'A1',row:1,column:1,available:true}]};
const request=(path,extra='')=>new Request('https://api.example/trips/'+path+'?id='+id+extra);
test('chi tiết và ghế đóng mặc định',async()=>{assert.equal((await worker.fetch(request('detail'))).status,503);assert.equal((await worker.fetch(request('seats','&from=0&to=2'))).status,503);});
test('chỉ dữ liệu công khai và đúng chặng',async()=>{const w=createWorker(undefined,{detail:async()=>({...detail,phone:'private'}),seats:async()=>({...inv,private:'secret'})});assert.deepEqual(await (await w.fetch(request('detail'))).json(),detail);assert.deepEqual(await (await w.fetch(request('seats','&from=0&to=2'))).json(),inv);assert.equal((await w.fetch(request('seats','&from=0&to=1'))).status,400);});
test('từ chối ghế sai chặng và lỗi nhà cung cấp',async()=>{const w=createWorker(undefined,{detail:async()=>detail,seats:async()=>({...inv,to:3})});assert.equal((await w.fetch(request('seats','&from=0&to=2'))).status,503);assert.equal((await w.fetch(request('seats','&from=2&to=0'))).status,400);});
