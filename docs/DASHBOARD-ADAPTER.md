# Adapter dashboard
createDashboardRepository gọi dashboard_summary_v1 bằng actor và vai trò do lớp xác thực máy chủ cung cấp. Không nhận vai trò từ truy vấn trình duyệt. Lọc DTO, không chuyển tiếp trường riêng tư, không dùng số 0 giả khi lỗi. Chỉ HTTPS đến origin Supabase hợp lệ, giới hạn thời gian, không chuyển hướng hoặc cache dữ liệu người dùng.
DASHBOARD_ENABLED mặc định tắt; chưa gắn vào Worker. Cần hợp nhất PR #38, nghiệm thu Auth/RLS trên staging, phân quyền nhà xe và kiểm tra dữ liệu thực trước khi bật. Không kết nối hosted trong lượt xây dựng.
