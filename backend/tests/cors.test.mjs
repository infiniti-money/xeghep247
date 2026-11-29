import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.ts';
const origin='https://app.example';
const env={ALLOWED_ORIGINS:origin};
const request=(o,method='GET',extra={})=>new Request('https://api.example/health',{method,headers:{Origin:o,...extra}});
test('configured origin receives exact CORS header',async()=>{
 const r=await worker.fetch(request(origin),env);
 assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
 assert.equal(r.headers.get('Vary'),'Origin');
});
test('unknown, wildcard and unconfigured origins are denied',async()=>{
 for(const [o,e] of [[origin,{}],['https://app.example.evil',env],[origin,{ALLOWED_ORIGINS:'*'}]]){
 const r=await worker.fetch(request(o),e);assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 }
});
test('preflight permits GET only',async()=>{
 const ok=await worker.fetch(request(origin,'OPTIONS',{'Access-Control-Request-Method':'GET'}),env);
 assert.equal(ok.status,204);
 const bad=await worker.fetch(request(origin,'OPTIONS',{'Access-Control-Request-Method':'POST'}),env);
 assert.equal(bad.status,400);
});
