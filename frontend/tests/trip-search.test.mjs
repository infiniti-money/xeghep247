import test from "node:test";
import assert from "node:assert/strict";
import {searchTrips} from "../src/app/trip-search.mjs";
const query={service:"passenger",origin:"Hà Nội & A",destination:"Huế",date:"2027-01-01",quantity:"2"};
test("encodes query and handles unavailable database",async()=>{
 assert.equal(await searchTrips("https://api.example",query,{fetcher:async(url,opts)=>{
  assert.equal(url.pathname,"/trips/search");assert.equal(url.searchParams.get("origin"),query.origin);
  assert.equal(url.searchParams.get("quantity"),"2");assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");
  return new Response(null,{status:503});
 }}),"unavailable");
});
test("rejects insecure configuration and invalid constraints without network",async()=>{
 const fetcher=()=>{assert.fail("unexpected network")};
 assert.equal(await searchTrips("http://api.example",query,{fetcher}),"unconfigured");
 assert.equal(await searchTrips("https://api.example",{...query,service:"cargo"},{fetcher}),"invalid");
 assert.equal(await searchTrips("https://api.example",{...query,service:"passenger",returnDate:"2027-01-02"},{fetcher}),"invalid");
});
test("does not interpret unknown successful payload as inventory",async()=>{
 assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>Response.json([])}),"unsupported_response");
});
test("handles invalid request and network failure",async()=>{
 assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>new Response(null,{status:400})}),"invalid");
 assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>{throw Error("network")}}),"error");
});
test("cancelled request never starts",async()=>{
 const c=new AbortController();c.abort();
 assert.equal(await searchTrips("https://api.example",query,{signal:c.signal,fetcher:()=>assert.fail("unexpected network")}),"cancelled");
});

test("forwards cargo volume and tourism return date",async()=>{
 for(const [extra,key,value] of [[{service:"cargo",volume:"0.25"},"volume","0.25"],[{service:"tourism",returnDate:"2027-01-02"},"returnDate","2027-01-02"]]){
  assert.equal(await searchTrips("https://api.example",{...query,...extra},{fetcher:async url=>{assert.equal(url.searchParams.get(key),value);return new Response(null,{status:503});}}),"unavailable");
 }
});

const validTrip={id:"12345678-1234-1234-1234-123456789abc",service:"passenger",departureTime:"2027-01-01T01:00:00Z",arrivalTime:"2027-01-01T04:00:00Z"};
test("chấp nhận kết quả phiên bản 1 và không chuyển tiếp dữ liệu riêng tư",async()=>{
 const response=await searchTrips("https://api.example",query,{fetcher:async()=>Response.json({version:1,trips:[{...validTrip,phone:"private",origin_address:"private",latitude:21}]})});
 assert.deepEqual(response,{status:"success",trips:[validTrip]});
});
test("phân biệt danh sách rỗng với lỗi dữ liệu",async()=>{
 assert.deepEqual(await searchTrips("https://api.example",query,{fetcher:async()=>Response.json({version:1,trips:[]})}),{status:"success",trips:[]});
 for(const trips of [[{...validTrip,service:"cargo"}],[{...validTrip,arrivalTime:"2026-01-01T00:00:00Z"}],[{...validTrip,departureTime:"2027-02-30T01:00:00Z"}],[validTrip,validTrip],Array(101).fill(validTrip)]){
  assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>Response.json({version:1,trips})}),"unsupported_response");
 }
 assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>Response.json({version:2,trips:[]})}),"unsupported_response");
});
test("không hiển thị kết quả sau khi hủy trong lúc đọc JSON",async()=>{
 const c=new AbortController();
 const result=await searchTrips("https://api.example",query,{signal:c.signal,fetcher:async()=>({status:200,ok:true,headers:new Headers({"content-type":"application/json"}),json:async()=>{c.abort();return {version:1,trips:[validTrip]}}})});
 assert.equal(result,"cancelled");
});

test("chỉ chấp nhận kiểu nội dung JSON chính xác",async()=>{
 for(const type of ["application/jsonp","application/json-seq","application/json-invalid"]){
  assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>new Response(JSON.stringify({version:1,trips:[]}),{headers:{"content-type":type}})}),"unsupported_response");
 }
 assert.deepEqual(await searchTrips("https://api.example",query,{fetcher:async()=>new Response(JSON.stringify({version:1,trips:[]}),{headers:{"content-type":"application/json; charset=utf-8"}})}),{status:"success",trips:[]});
});
test("phản hồi đến sau thời hạn không được phân loại là kết quả máy chủ",async()=>{
 const result=await searchTrips("https://api.example",query,{timeoutMs:1,fetcher:async(_url,{signal})=>{
  await new Promise(resolve=>signal.addEventListener("abort",resolve,{once:true}));
  return new Response(null,{status:503});
 }});
 assert.equal(result,"error");
});
test("hết thời hạn khi đọc JSON được phân loại là lỗi kết nối",async()=>{
 const result=await searchTrips("https://api.example",query,{timeoutMs:1,fetcher:async(_url,{signal})=>({
  status:200,ok:true,headers:new Headers({"content-type":"application/json"}),
  json:async()=>{await new Promise(resolve=>signal.addEventListener("abort",resolve,{once:true}));throw Error("aborted");}
 })});
 assert.equal(result,"error");
});

test("kiểm tra đầu vào trước mạng: ngày lịch, địa điểm tương đương và giới hạn hành khách",async()=>{
 const fetcher=()=>assert.fail("không được gọi mạng khi đầu vào sai");
 for(const bad of [
  {...query,date:"2027-02-29"},
  {...query,origin:"  Hà Nội ",destination:"ha noi"},
  {...query,origin:"x".repeat(161)},
  {...query,quantity:"1.5"},
  {...query,quantity:"17"},
  {...query,service:"unknown"},
  {...query,volume:"0.1"}
 ]) assert.equal(await searchTrips("https://api.example",bad,{fetcher}),"invalid");
});
test("kiểm tra hàng hóa và ngày về du lịch theo giới hạn nghiệp vụ",async()=>{
 const fetcher=()=>assert.fail("không được gọi mạng khi đầu vào sai");
 for(const bad of [
  {...query,service:"cargo",quantity:"0.01",volume:"1"},
  {...query,service:"cargo",quantity:"10001",volume:"1"},
  {...query,service:"cargo",quantity:"10",volume:"0"},
  {...query,service:"tourism",returnDate:"2026-12-31"}
 ]) assert.equal(await searchTrips("https://api.example",bad,{fetcher}),"invalid");
 assert.equal(await searchTrips("https://api.example",{...query,service:"tourism",returnDate:"2027-01-02"},{fetcher:async()=>new Response(null,{status:503})}),"unavailable");
 assert.equal(await searchTrips("https://api.example",{...query,service:"cargo",quantity:"10",volume:"0.5"},{fetcher:async()=>new Response(null,{status:503})}),"unavailable");
});

test("kết quả khứ hồi phải có hai chuyến riêng và điểm công khai an toàn",async()=>{
 const out={id:"12345678-1234-1234-1234-123456789abc",service:"tourism",departureTime:"2027-01-01T01:00:00Z",arrivalTime:"2027-01-01T04:00:00Z",vehicleType:"limousine",stops:[{index:0,name:"Hà Nội"}]};
 const back={id:"12345678-1234-1234-1234-123456789abd",service:"tourism",departureTime:"2027-01-02T01:00:00Z",arrivalTime:"2027-01-02T04:00:00Z",vehicleType:"limousine",stops:[{index:0,name:"Huế"}]};
 const q={service:"tourism",origin:"Hà Nội",destination:"Huế",date:"2027-01-01",returnDate:"2027-01-02",quantity:"2"};
 const got=await searchTrips("https://api.example",q,{fetcher:async()=>Response.json({version:1,trips:[{...out,returnTrip:back,phone:"private"}]})});
 assert.deepEqual(got,{status:"success",trips:[{...out,returnTrip:back}]});
 for(const bad of [{...out},{...out,returnTrip:{...back,id:out.id}},{...out,returnTrip:{...back,departureTime:"2026-12-31T01:00:00Z"}}])assert.equal(await searchTrips("https://api.example",q,{fetcher:async()=>Response.json({version:1,trips:[bad]})}),"unsupported_response");
});

test("bao xe chỉ được gửi cùng tìm kiếm du lịch khứ hồi",async()=>{
 const q={service:"tourism",origin:"A",destination:"B",date:"2027-01-01",returnDate:"2027-01-02",quantity:"2",charter:true};
 const result=await searchTrips("https://api.example",q,{fetcher:async url=>{assert.equal(url.searchParams.get("charter"),"true");return Response.json({version:1,trips:[]});}});
 assert.deepEqual(result,{status:"success",trips:[]});
 assert.equal(await searchTrips("https://api.example",{...q,returnDate:undefined},{fetcher:async()=>assert.fail("không được gọi mạng")}),"invalid");
});
