# Các cấu hình cần bổ sung
- GitHub Pages: workflow 46132844474 trên main dcf2cb1 thành công. Chuyển sang xuất tài liệu kỹ thuật, bỏ /demo/ công khai; chờ CI, triển khai mới và kiểm tra HTTP.
- Cloudflare: kết nối Pages Free (thư mục gốc frontend, thư mục xuất out), Workers Free; cấu hình mã truy cập qua kho bí mật, không đưa vào commit; chưa xác minh URL ứng dụng chính thức.
- Supabase: chọn dự án gói miễn phí, kiểm tra phần mở rộng lược đồ, kiểm thử cục bộ và công cụ tư vấn, tạo bản chuyển đổi lược đồ chính thức; cấu hình URL và publishable key, khóa bí mật chỉ dùng ở máy chủ.
- API: hoàn thiện xác thực, tìm chuyến, đăng chuyến, ghép hàng và đặt ghế thật; giao diện không được gửi giao dịch hoặc hiển thị dữ liệu giả như dữ liệu thật khi thiếu cấu hình.
- Vận hành: bảng giá, hotline, thông tin doanh nghiệp, xác minh giấy phép vận tải/du lịch và bảo vệ dữ liệu trước thương mại.
- Health API: đã sửa hợp đồng phản hồi khi chưa cấu hình database thành `degraded`/`ready=false`; vẫn cần cấu hình Supabase và phép kiểm tra kết nối thật trước khi có thể báo sẵn sàng. HTTP 200 ở endpoint health chỉ cho biết Worker đang phản hồi.

Không chặn việc viết mã và kiểm thử độc lập; không kích hoạt tính phí.

- Frontend: cấu hình NEXT_PUBLIC_API_URL là origin HTTPS của Worker (không chứa thông tin bí mật); Worker cần CORS cho origin Cloudflare Pages và kiểm tra trạng thái sẵn sàng thực tế của cơ sở dữ liệu. Kiểm tra trạng thái không thay thế xác thực hoặc nghiệm thu nghiệp vụ.

- Worker: đặt ALLOWED_ORIGINS thành danh sách nguồn HTTPS chính xác, phân cách bằng dấu phẩy (không có dấu gạch chéo cuối, ký tự đại diện hoặc đường dẫn). CORS không thay thế xác thực; các API ghi dữ liệu yêu cầu xác thực phải có chính sách phân quyền và preflight riêng.

- Tìm chuyến PostGIS: lược đồ hiện có địa chỉ/tọa độ chi tiết nhưng thiếu mã địa danh công khai đã chuẩn hóa và nguồn tọa độ/định tuyến được phép sử dụng. Cần xác minh điều kiện công khai chuyến, ghép theo chặng, tồn ghế thực và khứ hồi; chỉ trả DTO tối thiểu phiên bản 1 từ API, không cấp đọc trực tiếp bảng trips cho anon, không đưa service_role vào frontend. Chưa kết nối dự án Supabase hoặc chạy migration production.

- Kết nối sau: chỉ bật SEARCH_ENABLED=true sau khi nghiệm thu RPC, dữ liệu địa danh công khai và quyền, dùng SUPABASE_URL và SUPABASE_SECRET_KEY trong kho bí mật Worker; không đặt secret vào NEXT_PUBLIC_*. Bản nháp SQL chạy CI nội bộ, chưa migration production. Cần xác thực, kiểm thử hành khách/du lịch theo đoạn và khứ hồi, xác minh tài xế/giấy tờ và điều kiện công khai trước khi mở tìm kiếm thực tế. Không bật billing.

- Ghép hàng: đã xây dựng bản nháp RPC hai bên; cần API xác thực lấy actor từ phiên xác minh, kiểm thử cạnh tranh nhiều đơn/chuyến và xác minh quy trình hủy/hoàn phí trước khi bật giao dịch. Không nhận actor do trình duyệt tự khai báo.

- GitHub Pages: lượt 46733036259 chạy lại thành công, lượt 46734308137 tải artifact 15535745543 thành công nhưng deploy báo chưa thấy metadata. Đã xác minh artifact tồn tại qua REST API. Bổ sung kiểm tra đúng ID/run, tối đa 8 lượt, quyền actions:read, kiểm thử bằng gh giả lập; chỉ deploy nếu metadata xuất hiện. Chờ CI và triển khai main thực tế; không khôi phục demo.

- Du lịch: còn triển khai giữ/hủy cả hai chiều trong cùng giao dịch và khóa bao xe toàn chuyến; truy vấn tồn ghế chỉ là ảnh chụp thời điểm đọc. Cần dữ liệu lịch trình, địa danh và chính sách giá đã phê duyệt. Không bật production.

- RPC giữ/hủy khứ hồi đã viết mã, cần bảng cặp đơn bất biến, ràng buộc không cho thao tác đơn lẻ phá cặp, xác nhận hai chiều và kiểm thử đa phiên. Không bật API khứ hồi trước khi đủ các điều kiện này.

- Dashboard: RPC thống kê theo vai trò đã viết mã; cần adapter máy chủ và kiểm thử staging với tài khoản khác chủ, dữ liệu thực, nhà xe và chính sách quản trị. Không tự cấp quyền admin hoặc mở dữ liệu cho client.

- Khứ hồi: đã bổ sung cặp và xác nhận nguyên tử ở bản nháp SQL, guard ở dispatcher lệnh đơn lẻ. Cần adapter cặp sử dụng duy nhất ID cặp và kiểm tra thành viên trong giữ/hủy, không cho gọi RPC cấp thấp tùy ý; kiểm thử nhiều phiên và tài xế khác nhau. Chưa mở giao dịch production.

- Cặp khứ hồi: đã chuẩn bị giữ/hủy theo ID cặp trong SQL, cần nghiệm thu CI, adapter và giới hạn RPC cấp thấp một chiều (service_role vẫn có quyền trực tiếp); chưa mở giao dịch. Cần kiểm thử nhiều phiên và hai tài xế khác nhau.
