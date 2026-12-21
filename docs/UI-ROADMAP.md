# Ưu tiên giao diện P4
- [x] Giao diện mobile-first ba dịch vụ; hợp đồng tìm chuyến tối thiểu, kết quả rỗng/lỗi, giờ Việt Nam. PR #22 đã hợp nhất.
- [x] GitHub Pages chỉ xuất tài liệu kỹ thuật, không phát hành /demo/.
- [ ] Bản nháp đăng chuyến ba dịch vụ, giới hạn kg/m³, số ghế, giờ đi/đến, điểm trung gian, khứ hồi và bao xe. Kiểm tra nội bộ, chờ CI; không lưu/gửi dữ liệu và nút đăng thật vẫn khóa.
- [ ] Cloudflare Pages: static export root, cấu hình và xác minh URL sau khi hoàn thiện.
- [ ] UI kết nối Auth/API thật, phân quyền thực, đăng hàng, chuyến/đơn, lịch trình, quản trị, bản đồ và giá cước.
- [ ] Kiểm thử trình duyệt mobile/desktop, keyboard, accessibility, loading/error/empty states, end-to-end với môi trường test.

Xây dựng trước kết nối sau. Không hiển thị dữ liệu mẫu như thật; không nhập địa chỉ cá nhân vào bản nháp. Giao diện hợp lệ không thay thế nghiệm thu nghiệp vụ, tài xế, xe, tồn ghế và quyền ở máy chủ.

- [ ] Chi tiết chuyến và sơ đồ ghế theo đoạn: hợp đồng đọc DTO tối thiểu, provider độc lập mặc định tắt, chỉ chọn ghế từ kết quả hợp lệ, không giữ chỗ. Cần adapter database kiểm tra công bố chuyến/ghế và kiểm thử browser; không coi dữ liệu nội bộ là production.

- [ ] Kiểm thử Playwright Chromium trên static export nội bộ, desktop 1280px và mobile Pixel 7: chuyển dịch vụ, lỗi thiếu API, bản nháp khứ hồi, khóa đăng nhập/giao dịch, điều hướng bàn phím và tràn ngang. Chờ workflow browser; không cần Supabase/Cloudflare. Chưa bao phủ giao dịch thật, Safari và đầy đủ WCAG.

- [x] PR #34: E2E Chromium 8/8 trên desktop và mobile, đã hợp nhất. Chưa nghiệm thu giao dịch thật.
- [ ] Bản nháp đăng hàng riêng, khung giờ lấy hàng, kg/m³, loại hàng, kiểm tra tại chỗ và E2E. Không lưu/gửi hoặc tự định giá; chờ CI mới.

- [ ] P4 — biểu mẫu bản nháp chuyến: gắn aria-invalid và aria-describedby cho tất cả nhóm lỗi dịch vụ/tuyến/thời gian/sức chứa/loại hành trình/chiều về/điểm trung gian; vùng kết quả dùng role=status và aria-atomic. E2E mobile kiểm tra lỗi địa danh được trình đọc màn hình liên kết đúng trường và được xóa sau khi sửa. Chờ CI; không gửi dữ liệu hoặc mở đăng chuyến thật.


## P4 — Sơ đồ phương tiện trong bản nháp (21/12/2026)
- [ ] Bản nháp chuyến khách/du lịch chọn loại xe 4 chỗ, 7 chỗ, 16 chỗ hoặc limousine 9 chỗ; tự đặt số ghế tối đa theo loại xe và cho phép khai báo số ghế khai thác thấp hơn.
- [ ] Sơ đồ ghế chỉ minh họa bố trí, có nhãn trợ năng, không thể chọn/giữ ghế và không được hiểu là tồn ghế thực.
- [ ] Unit test giới hạn sức chứa và E2E mobile 390px; xác minh loại xe, số ghế và layout đồng bộ, không tràn ngang.
- [ ] Không dùng API, fixture hoặc dữ liệu production; không lưu/gửi bản nháp và nút giao dịch tiếp tục khóa.


## P4.5–P4.8 — Không gian quản lý theo vai trò (21/12/2026)
- [ ] Hành khách: đặt chỗ, lịch sử chuyến và trạng thái xác nhận.
- [ ] Chủ hàng: đơn hàng, tải trọng kg/m³, báo giá và lịch sử giao.
- [ ] Tài xế/nhà xe: lịch chạy, phương tiện, giấy tờ, trạng thái xác minh và lịch sử vận hành.
- [ ] Admin: duyệt giấy tờ, giám sát trạng thái và nhật ký kiểm toán; không tải tài liệu riêng tư trực tiếp từ client.
- [ ] Khi API chưa sẵn sàng, hiển thị trạng thái rõ ràng và khóa mọi hành động ghi.


## P4.1–P4.10 — Checklist nghiệm thu theo giao diện (21/12/2026)
- [x] P4.1: chọn 3 dịch vụ; form có validation và trạng thái API chưa sẵn sàng; giao dịch bị khóa.
- [x] P4.2: chọn điểm đón/trả theo thứ tự; sơ đồ ghế không tự sinh; hiển thị chưa chọn chặng/đang tải/không có DTO hoặc danh sách ghế rỗng; ghế chỉ hiện từ DTO đã decode đúng trip/from/to.
- [x] P4.3: bản nháp nhiều điểm, thứ tự điểm, tối đa 8 điểm trung gian không trùng.
- [x] P4.4: một chiều/khứ hồi/bao xe; loại xe chiều về riêng và validation.
- [x] P4.5: dashboard tài xế có lịch chạy, khu vực phương tiện và hồ sơ đăng ký/bảo hiểm/đăng kiểm/giấy phép; dữ liệu rỗng, upload/chỉnh sửa khóa khi chưa có API.
- [x] P4.6: dashboard chủ hàng có đơn hàng, báo giá, tải trọng và trạng thái chưa có dữ liệu.
- [x] P4.7: dashboard hành khách có đặt chỗ, lịch sử và trạng thái chưa có dữ liệu.
- [x] P4.8: admin có khu vực hồ sơ, giám sát, nhật ký; không tải giấy tờ riêng tư trực tiếp từ client.
- [ ] P4.9: CI Chromium/WebKit phải pass trên cùng SHA; responsive 390/1280/1440, keyboard, forced-colors, reduced-motion và trợ năng cần review đầy đủ.
- [ ] P4.10: static export build đã pass; HTTP 200 + MIME + body CSS/JS được bổ sung vào E2E, chờ Browser CI.
- [ ] UI gate chỉ đóng khi P4.9/P4.10 pass và có rà soát diff. Vai trò nhà xe riêng chưa được mô hình hóa; hiện dashboard tài xế bao gồm quản lý xe.



## Kết quả kiểm thử P4.1–P4.10 — 21/12/2026
- [x] P4.9: Browser CI pass trên Chromium/WebKit desktop/mobile; responsive 390/768/1440px; keyboard/focus-visible, reduced-motion và forced-colors. 72/72 E2E pass trên head `302dcef053a76c990bcbee38740c68035c32fcea`.
- [x] P4.10: static export build pass; HTTP 200 cho root, CSS và JS; xác minh MIME và body assets không rỗng.
- [x] P4.5–P4.8: bổ sung dashboard preview có thể chuyển vai trò hành khách/chủ hàng/tài xế-nhà xe/quản trị; dữ liệu rỗng, không cấp quyền, mọi thao tác ghi bị khóa. Nhà xe chưa là role Auth riêng.
- [x] P4.2: danh sách ghế rỗng hợp lệ được giữ rỗng; sai trip/from/to bị từ chối; không giữ chỗ.
- UI gate tự động P4.1–P4.10 đóng ở phạm vi giao diện và static export.
- Giới hạn còn lại: kiểm thử screen reader thủ công/WCAG đầy đủ, Safari trên thiết bị iOS thật, dữ liệu API production, Auth/RLS, quyền và quy trình tài liệu private chưa được nghiệm thu. Không coi UI pass là production release.



## Bổ sung nghiệm thu ổn định đổi chiều tuyến — 21/12/2026
- [x] Đồng bộ state tuyến tức thời qua ref trong onChange và khi hoán đổi điểm đi/đến.
- [x] E2E chờ hai input ổn định trước khi đổi chiều; WebKit desktop/mobile và Chromium desktop/mobile pass trên head 711c8ed1a52d066faa87e782b501f68d4db30874.
- 72/72 E2E pass; CI frontend/backend/database pass. Đây là kết quả cuối sau khi sửa race.
