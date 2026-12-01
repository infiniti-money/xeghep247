# Xác thực và phân quyền — xây dựng trước, kết nối sau

API GET /profile đã có lớp kiểm tra Bearer, giao diện nhà cung cấp xác thực và lọc dữ liệu hồ sơ. Mặc định trả 503 nếu chưa gắn nhà cung cấp. Kiểm thử dùng dependency injection chỉ trong nội bộ, không tạo phiên thật hay tài khoản mẫu trên web.

Vai trò lấy từ hồ sơ tin cậy của máy chủ; không tin user_metadata, vai trò hoặc mã actor do trình duyệt khai báo. Kiểm tra quyền thao tác là điều kiện cần, không thay thế RLS hoặc kiểm tra quyền sở hữu trong RPC.

Cần triển khai adapter xác minh token Supabase, đọc hồ sơ bằng quyền tối thiểu, quản lý phiên và đăng xuất, email/mật khẩu và Google OAuth, hạn chế tốc độ, kiểm thử IDOR/thu hồi token, hồ sơ nhà xe và điều kiện vận hành. Chưa mở API ghi, chưa bật đăng nhập production; không cần secret để chạy CI hiện tại.

Giao diện tài khoản: biểu mẫu email/mật khẩu đăng nhập/đăng ký, adapter độc lập, xác minh hồ sơ qua Worker, token chỉ trong bộ nhớ, đăng xuất/thu hồi, bảng chức năng theo vai trò đã xác minh. Mặc định không truyền provider nên trường nhập và đăng nhập bị khóa; Google OAuth, vai trò nhà xe, session refresh, kiểm thử trình duyệt và các API dashboard vẫn chưa hoàn thiện. Không gắn dữ liệu thật hoặc mở giao dịch.

Dashboard: API /dashboard lấy actor/role từ hồ sơ xác thực, lọc chỉ số theo vai trò; giao diện thẻ responsive, loading/lỗi/làm mới và không giả số 0 khi thiếu dữ liệu. Provider thống kê mặc định tắt, còn cần truy vấn SQL theo chủ sở hữu và phân quyền nhà xe riêng, kiểm thử browser với phiên thật. Không kết nối production.
