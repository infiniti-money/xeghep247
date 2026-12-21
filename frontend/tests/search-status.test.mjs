import test from "node:test";
import assert from "node:assert/strict";
import {searchStatusMessage} from "../src/app/search-status.mjs";

test("trạng thái tìm chuyến có thông báo tiếng Việt tương ứng",()=>{
  assert.match(searchStatusMessage("unconfigured"),/Chưa cấu hình API/);
  assert.match(searchStatusMessage("invalid"),/kiểm tra lại/);
  assert.match(searchStatusMessage("unavailable"),/chưa sẵn sàng/);
  assert.match(searchStatusMessage("error"),/thử lại sau/);
  assert.match(searchStatusMessage("unsupported_response"),/chưa thể xác minh/);
  assert.equal(searchStatusMessage("cancelled"),"");
});

test("trạng thái không biết hoặc sai kiểu không làm mất thông báo",()=>{
  assert.match(searchStatusMessage("future_status"),/chưa hoàn tất/);
  assert.match(searchStatusMessage(null),/Không thể xác định/);
  assert.match(searchStatusMessage(undefined),/Không thể xác định/);
});
