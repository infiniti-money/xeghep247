# Adapter nghiệp vụ máy chủ
Adapter createCommandRepository gọi execute_existing_command_v1 với actor xác thực, khóa chống trùng và lệnh đã kiểm tra; chỉ chấp nhận biên nhận có ID đúng với đối tượng yêu cầu. Mặc định không được khởi tạo, chỉ hỗ trợ ghép hàng/ghế hiện hữu, không gửi lệnh tạo mới. Bí mật chỉ ở máy chủ, HTTPS đến origin Supabase hợp lệ, không chuyển hướng, giới hạn thời gian, không tự thử lại yêu cầu ghi.

Điều kiện bật: hợp nhất và nghiệm thu PR biên nhận SQL, khóa thao tác đơn lẻ đối với cặp khứ hồi, kiểm thử đồng thời, Auth và RLS, kiểm thử staging. COMMANDS_ENABLED vẫn tắt và không gắn adapter vào Worker mặc định. Kết quả accepted là biên nhận xử lý, không phải xác nhận giữ/đặt ghế. Không kết nối hosted hoặc kích hoạt phí.
