import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {searchTrips} from "../src/app/trip-search.mjs";
const page=readFileSync(new URL("../src/app/page.tsx",import.meta.url),"utf8");
test("public UI fails closed before backend integration",async()=>{
  assert.match(page,/Dịch vụ tìm chuyến chưa sẵn sàng/);
  assert.match(page,/Chưa cấu hình API tìm chuyến/);
  assert.match(page,/Chưa thể xác minh dữ liệu chuyến từ máy chủ/);
  assert.match(page,/<button className="primary" disabled>Đăng chuyến/);
  assert.match(page,/<AccountPanel\/>/);
  const account=readFileSync(new URL("../src/app/account-panel.tsx",import.meta.url),"utf8");
  assert.match(account,/disabled=\{!provider\|\|!base\|\|busy\}/);
  assert.doesNotMatch(page,/sample\.filter|setDrafts|Vai trò minh họa|Bận mẫu/);
  const query={service:"passenger",origin:"Hà Nội",destination:"Huế",date:"2027-01-01",quantity:"1"};
  assert.equal(await searchTrips(undefined,query,{fetcher:()=>assert.fail("unexpected network")}),"unconfigured");
  assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>new Response(null,{status:503})}),"unavailable");
  assert.equal(await searchTrips("https://api.example",query,{fetcher:async()=>Response.json({trips:[{id:"unverified"}]})}),"unsupported_response");
});
