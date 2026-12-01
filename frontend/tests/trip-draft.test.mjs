import test from "node:test";
import assert from "node:assert/strict";
import {validateTripDraft} from "../src/app/trip-draft.mjs";
const d={service:"passenger",origin:"Hà Nội",destination:"Huế",departure:"2027-01-01T07:00",arrival:"2027-01-01T18:00",weight:"100",volume:"2.5",seats:"4",kind:"one",returnDeparture:"",stops:""};
test("ba dịch vụ hợp lệ ở mức bản nháp",()=>{for(const service of ["cargo","passenger","tourism"])assert.equal(validateTripDraft({...d,service}).valid,true);});
test("chặn địa danh trùng, ngày sai, thời gian đảo",()=>{for(const extra of [{destination:" hà nội "},{departure:"2027-02-30T07:00"},{arrival:"2026-12-30T12:00"}])assert.equal(validateTripDraft({...d,...extra}).valid,false);});
test("kiểm tra tải trọng và ghế theo loại",()=>{for(const extra of [{seats:"1.5"},{seats:"101"},{service:"cargo",weight:"0"},{service:"cargo",volume:"1001"},{service:"cargo",weight:"Infinity"}])assert.equal(validateTripDraft({...d,...extra}).valid,false);});
test("du lịch nhiều điểm, khứ hồi và bao xe",()=>{
 const t={...d,service:"tourism",kind:"round",returnDeparture:"2027-01-02T08:00",stops:"Thanh Hóa\nVinh"};
 assert.equal(validateTripDraft(t).valid,true);
 for(const extra of [{returnDeparture:"2026-12-30T08:00"},{stops:"Huế"},{stops:"Vinh\nvinh"},{stops:Array.from({length:9},(_,i)=>"Điểm "+i).join("\n")}])assert.equal(validateTripDraft({...t,...extra}).valid,false);
 assert.equal(validateTripDraft({...t,kind:"charter",returnDeparture:""}).valid,true);
});
