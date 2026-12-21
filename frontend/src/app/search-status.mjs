// Thông điệp trạng thái tìm chuyến tập trung, luôn có nội dung an toàn cho trạng thái chưa biết.
const messages = Object.freeze({
  unconfigured: "Chưa cấu hình API tìm chuyến.",
  unsupported: "Dịch vụ này chưa hỗ trợ đầy đủ điều kiện tìm kiếm.",
  cancelled: "",
  invalid: "Thông tin tìm chuyến chưa hợp lệ. Vui lòng kiểm tra lại các trường đã nhập.",
  unavailable: "Dịch vụ tìm chuyến chưa sẵn sàng. Vui lòng quay lại sau.",
  error: "Không thể kết nối dịch vụ tìm chuyến. Vui lòng thử lại sau.",
  unsupported_response: "Máy chủ trả về dữ liệu chưa đúng định dạng; chưa thể xác minh chuyến.",
});

export function searchStatusMessage(status) {
  if (typeof status !== "string") return "Không thể xác định trạng thái tìm chuyến.";
  return Object.hasOwn(messages, status)
    ? messages[status]
    : "Tìm chuyến chưa hoàn tất. Vui lòng thử lại sau.";
}
