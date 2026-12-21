// Chuẩn hóa chỉ để so sánh địa danh; giữ nguyên chuỗi người dùng nhập.
export function normalizePlaceName(value) {
 if(typeof value!=="string") return "";
 return value.normalize("NFKC").normalize("NFD").replace(/\\p{M}/gu,"").replace(/[đĐ]/g,c=>c==="Đ"?"D":"d").replace(/\\s+/gu," ").trim().toLocaleLowerCase("vi-VN");
}
