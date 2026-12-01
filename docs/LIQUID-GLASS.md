# Giao diện Liquid Glass
Hệ thống màu sáng/tối tự động theo thiết bị, kính bán trong suốt ở thanh điều hướng và thanh đầu trang, nền đặc dự phòng khi không hỗ trợ backdrop-filter, các thẻ dịch vụ/biểu mẫu/dashboard/sơ đồ ghế dùng chung biến màu. Tối ưu mobile và desktop, vùng chạm 48px cho thao tác chính, focus rõ, hỗ trợ reduced-motion và forced-colors. Không thêm thư viện giao diện hoặc yêu cầu mạng.
Bộ E2E kiểm tra cả hai chế độ trên desktop và mobile, focus bàn phím, tràn ngang và khóa đăng nhập khi thiếu kết nối. Chờ CI mới; chưa nghiệm thu trực quan trên Safari/iOS thực tế, chưa tuyên bố đạt đầy đủ WCAG. Không thay đổi quyền hoặc bật giao dịch.

Mở rộng E2E sang WebKit desktop và mô phỏng iPhone 13, giữ Chromium desktop/mobile, chạy cùng bộ kiểm thử sáng/tối, biểu mẫu, bàn phím và giao dịch khóa mặc định. Chờ CI thực tế; WebKit Linux không thay thế kiểm thử Safari trên iPhone thật.
