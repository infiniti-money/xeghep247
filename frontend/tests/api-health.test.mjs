import test from "node:test";
import assert from "node:assert/strict";
import {checkApi} from "../src/app/api-health.mjs";
const base="https://api.example.com";
const response=(body,status=200)=>async()=>Response.json(body,{status});
test("missing or unsafe configuration never fetches",async()=>{
 for(const url of ["","http://api.example.com","https://u:p@api.example.com","https://api.example.com/path","https://api.example.com/?token=x"])
 assert.equal(await checkApi(url,{fetcher:()=>{throw Error("unexpected fetch")}}),"unconfigured");
});
test("health distinguishes database readiness",async()=>{
 for(const database of ["ready","not_configured",undefined]) {
  const ready=database==="ready";
  assert.equal(await checkApi(base,{fetcher:response({service:"xeghep247-api",status:"ok",ready,database})}),ready?"ready":"unavailable");
 }
 assert.equal(await checkApi(base,{fetcher:response({service:"xeghep247-api",status:"ok",ready:true,database:"not_configured"})}),"database_unavailable");
});
test("rejects wrong service and HTTP failure",async()=>{
 assert.equal(await checkApi(base,{fetcher:response({status:"ok",ready:true,database:"ready"})}),"unavailable");
 assert.equal(await checkApi(base,{fetcher:response({service:"xeghep247-api",status:"ok",database:"ready"})}),"unavailable");
 assert.equal(await checkApi(base,{fetcher:response({},503)}),"unavailable");
});
test("timeout aborts request",async()=>{
 assert.equal(await checkApi(base,{timeoutMs:5,fetcher:(_,options)=>new Promise((resolve,reject)=>options.signal.addEventListener("abort",()=>reject(Error("aborted"))))}),"unavailable");
});

test("health không chấp nhận phản hồi JSON đến sau thời hạn",async()=>{
 const result=await checkApi(base,{timeoutMs:1,fetcher:async(_url,{signal})=>{
  await new Promise(resolve=>signal.addEventListener("abort",resolve,{once:true}));
  return Response.json({service:"xeghep247-api",status:"ok",ready:true,database:"ready"});
 }});
 assert.equal(result,"unavailable");
});
test("health từ chối kiểu nội dung không phải JSON",async()=>{
 for(const type of ["text/html","application/jsonp","application/json-seq"]){
  const fetcher=async()=>new Response(JSON.stringify({service:"xeghep247-api",status:"ok",ready:true,database:"ready"}),{headers:{"content-type":type}});
  assert.equal(await checkApi(base,{fetcher}),"unavailable");
 }
});
test("health hết thời hạn khi đọc JSON không báo sẵn sàng",async()=>{
 const result=await checkApi(base,{timeoutMs:1,fetcher:async()=>({
  status:200,ok:true,headers:new Headers({"content-type":"application/json"}),
  json:async()=>{await new Promise(resolve=>setTimeout(resolve,5));return {service:"xeghep247-api",status:"ok",ready:true,database:"ready"};}
 })});
 assert.equal(result,"unavailable");
});

test("health degraded của Worker không bao giờ được hiểu là database sẵn sàng",async()=>{
 const fetcher=async()=>Response.json({service:"xeghep247-api",status:"degraded",ready:false,database:"not_configured"});
 assert.equal(await checkApi(base,{fetcher}),"unavailable");
});
test("health chỉ chấp nhận database ready khi trạng thái dịch vụ và cờ ready cùng xác nhận",async()=>{
 for(const body of [
  {service:"xeghep247-api",status:"degraded",ready:true,database:"ready"},
  {service:"xeghep247-api",status:"ok",ready:false,database:"ready"},
  {service:"xeghep247-api",status:"ok",ready:true,database:"not_configured"}
 ]){
  assert.notEqual(await checkApi(base,{fetcher:async()=>Response.json(body)}),"ready");
 }
});
