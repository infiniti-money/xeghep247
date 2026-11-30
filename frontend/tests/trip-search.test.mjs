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
test("rejects insecure configuration and unsupported constraints without network",async()=>{
 const fetcher=()=>{assert.fail("unexpected network")};
 assert.equal(await searchTrips("http://api.example",query,{fetcher}),"unconfigured");
 assert.equal(await searchTrips("https://api.example",{...query,service:"cargo"},{fetcher}),"invalid");
 assert.equal(await searchTrips("https://api.example",{...query,service:"tourism",returnDate:"2027-01-02"},{fetcher}),"unsupported");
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
