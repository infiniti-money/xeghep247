import test from "node:test";import assert from "node:assert/strict";import {validateCargoDraft} from "../src/app/cargo-draft.mjs";
const d={pickup:"Hà Nội",dropoff:"Huế",from:"2099-01-01T07:00",until:"2099-01-01T10:00",weight:"20.5",volume:"0.25",cargoType:"Hộp"};
test("bản nháp hàng hợp lệ",()=>assert.equal(validateCargoDraft(d).valid,true));
test("không trùng địa danh, ngày sai hoặc đảo giờ",()=>{for(const extra of [{dropoff:" hà nội "},{from:"2099-02-30T07:00"},{until:"2099-01-01T06:00"}])assert.equal(validateCargoDraft({...d,...extra}).valid,false)});
test("giới hạn kg, m³ và loại hàng",()=>{for(const extra of [{weight:"0"},{weight:"100001"},{volume:"0.001"},{volume:"1001"},{weight:"Infinity"},{cargoType:" "},{cargoType:"x".repeat(81)}])assert.equal(validateCargoDraft({...d,...extra}).valid,false)});
test("cùng địa danh không thành hai điểm vì dấu, chữ hoa hoặc khoảng trắng",()=>{
 for(const dropoff of ["Hà   Nội","HÀ\u00a0NỘI","Ha\u0300 No\u0323\u0302i"]){
  const result=validateCargoDraft({...d,dropoff});
  assert.equal(result.valid,false,dropoff);
  assert.deepEqual(Object.keys(result.errors),["route"]);
 }
 assert.equal(validateCargoDraft({...d,pickup:"Phủ   Lý",dropoff:"Nam Định"}).valid,true);
});
