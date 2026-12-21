import test from "node:test";
import assert from "node:assert/strict";
import {normalizePlaceName} from "../src/app/route-normalize.mjs";
test("so sánh địa danh không phân biệt dấu, chữ hoa, Unicode và khoảng trắng",()=>{
 for(const [a,b] of [["HÀ NỘI","Ha Noi"],["ĐÀ NẴNG","da nang"],["Hà\\u00a0Nội","ha   noi"],["Ho\\u0300a Bi\\u0300nh","Hòa Bình"]])assert.equal(normalizePlaceName(a),normalizePlaceName(b));
});
test("không làm thay đổi dữ liệu gốc và từ chối kiểu sai an toàn",()=>{
 const original="Ho\\u0300a Bi\\u0300nh";normalizePlaceName(original);assert.equal(original,"Ho\\u0300a Bi\\u0300nh");assert.equal(normalizePlaceName(null),"");
});
