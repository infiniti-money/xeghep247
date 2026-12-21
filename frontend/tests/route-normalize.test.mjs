import test from "node:test";
import assert from "node:assert/strict";
import {normalizePlaceName} from "../src/app/route-normalize.mjs";

test("chuẩn hóa chữ hoa, dấu tiếng Việt và khoảng trắng khi so sánh",()=>{
  assert.equal(normalizePlaceName("HÀ NỘI"),normalizePlaceName("Ha Noi"));
  assert.equal(normalizePlaceName("ĐÀ NẴNG"),normalizePlaceName("da nang"));
  assert.equal(normalizePlaceName("Hà\\u00a0Nội"),normalizePlaceName("ha   noi"));
  assert.equal(normalizePlaceName("  Thành   phố   Hồ Chí Minh  "),"thanh pho ho chi minh");
});

test("chuẩn hóa tương thích Unicode nhưng không sửa dữ liệu gốc",()=>{
  const decomposed="Ho\\u0300a Bi\\u0300nh";
  assert.equal(normalizePlaceName(decomposed),"hoa binh");
  assert.equal(decomposed,"Ho\\u0300a Bi\\u0300nh");
});

test("giá trị không phải chuỗi không làm hỏng kiểm tra",()=>{
  assert.equal(normalizePlaceName(null),"");
  assert.equal(normalizePlaceName(undefined),"");
});
