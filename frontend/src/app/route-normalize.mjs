// Chuẩn hóa để so sánh địa danh; không thay đổi nội dung người dùng đã nhập.
export function normalizePlaceName(value) {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFKC")
    .normalize("NFD")
    .replace(/\\p{M}/gu, "")
    .replace(/[đĐ]/g, character => character === "Đ" ? "D" : "d")
    .replace(/\\s+/gu, " ")
    .trim()
    .toLocaleLowerCase("vi-VN");
}
