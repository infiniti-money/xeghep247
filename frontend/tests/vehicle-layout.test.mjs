import test from "node:test";
import assert from "node:assert/strict";
import { vehicleLayoutFor, vehicleTypes } from "../src/app/vehicle-layout.mjs";

test("có sơ đồ tham khảo cho bốn nhóm xe", () => {
  const types = vehicleTypes();
  assert.deepEqual(types.map(item => item.id), ["sedan", "seven", "sixteen", "limousine"]);
  for (const item of types) {
    const layout = vehicleLayoutFor(item.id, item.capacity);
    assert.equal(layout.seats, item.capacity);
    assert.equal(layout.rows.flat().length, item.capacity);
  }
});

test("giới hạn số ghế theo loại xe và không trả sơ đồ cho loại không hợp lệ", () => {
  assert.equal(vehicleLayoutFor("limousine", 12).seats, 9);
  assert.equal(vehicleLayoutFor("seven", 4).rows.flat().length, 4);
  assert.equal(vehicleLayoutFor("unknown", 4), null);
  assert.equal(vehicleLayoutFor("sedan", 0).seats, 4);
});
