# Các cấu hình cần bổ sung
- GitHub Pages: workflow 46132844474 trên main dcf2cb1 thành công. Chuyển sang xuất tài liệu kỹ thuật, bỏ /demo/ công khai; chờ CI, triển khai mới và kiểm tra HTTP.
- Cloudflare: kết nối Pages Free (thư mục gốc frontend, thư mục xuất out), Workers Free; cấu hình mã truy cập qua kho bí mật, không đưa vào commit; chưa xác minh URL ứng dụng chính thức.
- Supabase: chọn dự án gói miễn phí, kiểm tra phần mở rộng lược đồ, kiểm thử cục bộ và công cụ tư vấn, tạo bản chuyển đổi lược đồ chính thức; cấu hình URL và publishable key, khóa bí mật chỉ dùng ở máy chủ.
- API: hoàn thiện xác thực, tìm chuyến, đăng chuyến, ghép hàng và đặt ghế thật; giao diện không được gửi giao dịch hoặc hiển thị dữ liệu giả như dữ liệu thật khi thiếu cấu hình.
- Vận hành: bảng giá, hotline, thông tin doanh nghiệp, xác minh giấy phép vận tải/du lịch và bảo vệ dữ liệu trước thương mại.
Không chặn việc viết mã và kiểm thử độc lập; không kích hoạt tính phí.

- Frontend: cấu hình NEXT_PUBLIC_API_URL là origin HTTPS của Worker (không chứa thông tin bí mật); Worker cần CORS cho origin Cloudflare Pages và kiểm tra trạng thái sẵn sàng thực tế của cơ sở dữ liệu. Kiểm tra trạng thái không thay thế xác thực hoặc nghiệm thu nghiệp vụ.

- Worker: đặt ALLOWED_ORIGINS thành danh sách nguồn HTTPS chính xác, phân cách bằng dấu phẩy (không có dấu gạch chéo cuối, ký tự đại diện hoặc đường dẫn). CORS không thay thế xác thực; các API ghi dữ liệu yêu cầu xác thực phải có chính sách phân quyền và preflight riêng.
