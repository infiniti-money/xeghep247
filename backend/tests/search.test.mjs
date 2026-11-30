import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.ts';
import {parseSearch} from '../src/search.ts';
const url=(overrides={})=>new URL('https://api.example/trips/search?'+new URLSearchParams({service:'passenger',origin:'Hà Nội',destination:'Hải Phòng',date:'2026-12-01',quantity:'2',...overrides}));
test('valid search for three services',()=>{for(const service of ['cargo','passenger','tourism'])assert.equal(parseSearch(url(service==='cargo'?{service,volume:'0.25'}:{service})).service,service);});
test('reject malformed inputs',()=>{for(const p of [{service:'other'},{origin:' '},{destination:'Hà Nội'},{date:'2026-02-30'},{quantity:'0'},{quantity:'1.5'},{quantity:'101'},{quantity:'Infinity'}])assert.equal(parseSearch(url(p)),null);});
test('search fails closed, no fabricated trips',async()=>{const r=await worker.fetch(new Request(url()));assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'search_not_configured'});assert.equal(r.headers.get('cache-control'),'no-store');});
test('invalid search and method',async()=>{assert.equal((await worker.fetch(new Request(url({quantity:'0'})))).status,400);assert.equal((await worker.fetch(new Request(url(),{method:'POST'}))).status,405);});
test('health remains compatible',async()=>{const r=await worker.fetch(new Request('https://api.example/health'));assert.equal((await r.json()).database,'not_configured');});

test('cargo requires bounded volume and rejects return dates',()=>{
 assert.equal(parseSearch(url({service:'cargo',volume:'0.25'})).volume,0.25);
 for(const p of [{},{volume:'0'},{volume:'100001'},{volume:'Infinity'},{volume:'0.001'},{volume:'1',returnDate:'2026-12-02'}])
  assert.equal(parseSearch(url({service:'cargo',...p})),null);
});
test('tourism return date must be valid and not precede departure',()=>{
 for(const returnDate of ['2026-12-01','2026-12-02'])
  assert.equal(parseSearch(url({service:'tourism',returnDate})).returnDate,returnDate);
 for(const returnDate of ['2026-11-30','2027-02-30',''])
  assert.equal(parseSearch(url({service:'tourism',returnDate})),null);
 assert.equal(parseSearch(url({returnDate:'2026-12-02'})),null);
 for(const service of ['passenger','tourism']) assert.equal(parseSearch(url({service,volume:'1'})),null);
});
test('new constraints fail closed at HTTP boundary',async()=>{
 for(const p of [{service:'cargo',volume:'1'},{service:'tourism',returnDate:'2026-12-02'}])
  assert.equal((await worker.fetch(new Request(url(p)))).status,503);
 for(const p of [{service:'cargo'},{service:'tourism',returnDate:'2026-11-30'}])
  assert.equal((await worker.fetch(new Request(url(p)))).status,400);
});
