# Hợp đồng lệnh nghiệp vụ — phát triển độc lập
Lớp parseCommand kiểm tra đăng hàng, đăng chuyến, đề nghị ghép hàng, xác nhận/hủy và giữ ghế. ID địa danh là UUID của danh mục được phê duyệt; thời gian UTC đến giây, kg/m³ tối đa hai chữ số thập phân. Không nhận actor, role, trạng thái, giá do client khai báo. Hành trình khứ hồi phải có giờ về, không bỏ qua điểm trung gian. Bao xe mới là loại bản nháp, chưa có cơ chế khóa toàn bộ xe.

Chưa gắn route HTTP ghi. Sau khi lớp xác thực hợp nhất, cần dispatcher lấy actor từ phiên đã xác minh, kiểm tra quyền sở hữu, trạng thái, tải trọng xe, thời gian hiện tại và tồn ghế bằng giao dịch SQL, chống replay/idempotency và trả lỗi an toàn. Giá lấy từ nguồn nghiệp vụ tin cậy. Không dùng parser để coi giao dịch đã thành công; không kết nối hosted trong lượt này.

POST /commands: đã xây dựng lớp điều phối, xác thực actor, role, Idempotency-Key, giới hạn JSON 16 KiB, thời gian, CORS POST riêng và lọc lỗi. Mặc định chưa có adapter ghi nên trả 503. Adapter phải bảo đảm idempotency bền vững trong giao dịch, quyền sở hữu, kiểm tra giá/tải/ghế; chưa triển khai adapter thật. Kiểm thử mock không chứng minh giao dịch production.
