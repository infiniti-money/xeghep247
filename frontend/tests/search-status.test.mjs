import test from "node:test";
import assert from "node:assert/strict";
import {searchStatusMessage} from "../src/app/search-status.mjs";
test("thông báo trạng thái tìm chuyến",()=>{
  assert.match(searchStatusMessage("unconfigured"),/Chưa cấu hình API/);
  assert.match(searchStatusMessage("invalid"),/kiểm tra lại/);
  assert.match(searchStatusMessage("unavailable"),/chưa sẵn sàng/);
  assert.match(searchStatusMessage("error"),/thử lại sau/);
  assert.match(searchStatusMessage("unsupported_response"),/chưa thể xác minh/);
  assert.equal(searchStatusMessage("cancelled"),"");
});
test("trạng thái không biết hoặc sai kiểu có thông báo dự phòng",()=>{
  assert.match(searchStatusMessage("future_status"),/chưa hoàn tất/);
  assert.match(searchStatusMessage(null),/Không thể xác định/);
});
