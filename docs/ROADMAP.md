# XeGhép247 — Lộ trình phát triển
Chỉ sử dụng gói miễn phí. Cloudflare Pages là ứng dụng chính thức; GitHub Pages chỉ tài liệu kỹ thuật, ngừng triển khai /demo/ công khai. Ba mảng: ghép hàng, ghép người, ghép ghế du lịch.
- [ ] P0: Khởi tạo Next.js + Tailwind, Worker, CI đã hợp nhất PR #1. Còn lockfile và hosting Cloudflare. Pages chỉ xuất tài liệu: CI và deploy workflow 46142144924 đạt; HTTP chưa xác minh.
- [ ] P1: Bản nháp SQL 13 bảng, PostGIS, GiST, RLS chỉ cho chủ sở hữu, ràng buộc loại trừ ghế theo chặng; CI database bổ sung. Cần nghiệm thu Supabase local/auth/storage/advisors và tạo migration chính thức.
- [ ] P2: Truy vấn SQL tìm chuyến ghép hàng phù hợp (10km, chiều tuyến, ETA tuyến tính sơ bộ, tải trọng/thể tích), PR #3 đã hợp nhất. PR #4 giữ/hủy ghế, PR #5 xác nhận hai bên, PR #6 concurrency, PR #7 giới hạn hành lý theo chặng đã hợp nhất. Còn kiểm thử tổng hành lý nhiều ghế, API xác thực và giao dịch ghép hàng nguyên tử.
- [ ] P3: Ưu tiên API thật và xác thực email/mật khẩu, hồ sơ, xe, chuyến, hàng, đặt ghế, API ghép chuyến, giá bằng VND; OTP tùy chọn.
- [ ] P4: Giao diện tài xế/chủ hàng/hành khách/nhà xe/admin, Leaflet và bộ nhớ đệm định tuyến, ghế du lịch một chiều/khứ hồi, lịch trình nhiều điểm. PR #8–#13 đã hợp nhất: ưu tiên thiết bị di động, khoang xe 9/16 ghế, giá khứ hồi mẫu, điều hướng vai trò, lịch trình và chọn chặng. CI main dcf2cb1 đạt. Giữ dữ liệu và bộ kiểm thử nội bộ nhưng không tiếp tục phát hành bản demo công khai. Ưu tiên thay toàn bộ dữ liệu mẫu bằng API xác thực, dữ liệu thật và trạng thái lỗi/rỗng; khi thiếu cấu hình chặn gửi giao dịch. Còn tồn ghế chiều về, giá theo chặng, bảng điều khiển có phân quyền, kiểm thử đầu cuối và kiểm tra HTTP cơ bản.
- [ ] P5: kiểm thử RLS, đồng thời, bảo mật, CI/CD, triển khai; xác minh yêu cầu pháp lý/an toàn trước thương mại.
- [ ] P6: phát hành v0.1.0 sau khi nghiệm thu đầu cuối.
- [ ] P7: hoàn thiện từ phản hồi.
P3/P4 (21/12/2026): API `/health` không còn trả `status: ok` khi cơ sở dữ liệu chưa cấu hình; trả `status: degraded`, `ready: false`, `database: not_configured`. Bổ sung hồi quy HTTP cho trạng thái này. Đây chỉ là health metadata, không phải readiness probe kết nối Supabase. Chờ CI trên nhánh sửa; chưa deploy.

Mỗi lượt kiểm tra main/PR/CI trước, thực hiện mã nguồn thực tế, cập nhật lộ trình, chỉ hợp nhất khi CI đạt. Không để lộ thông tin bí mật, không kích hoạt dịch vụ trả phí, không tuyên bố triển khai chưa xác minh.

P4: Chặn tìm chuyến giả, đăng chuyến và đăng nhập khi API chưa sẵn sàng; dữ liệu chuyến mẫu chỉ dùng trong kiểm thử. Giao diện chi tiết/ghế sẽ nối lại với dữ liệu API thật. Chờ CI và kiểm thử trình duyệt.

P3/P4: thêm kiểm tra health API HTTPS, giới hạn thời gian chờ, xác minh dịch vụ/cơ sở dữ liệu và trạng thái kết nối trên giao diện. Không mở giao dịch dựa vào health. Chờ CI; API nghiệp vụ và xác thực vẫn chưa triển khai.

P3/P4: Worker GET /trips/search xác thực tham số cho ba dịch vụ; dữ liệu không hợp lệ trả HTTP 400, dữ liệu hợp lệ trả HTTP 503 cho đến khi kết nối truy vấn cơ sở dữ liệu bảo vệ quyền riêng tư. Đã bổ sung kiểm thử CI máy chủ. Tại thời điểm ghi nhận còn chờ CI, RPC cơ sở dữ liệu, CORS và tích hợp giao diện; chưa tìm chuyến thật.

P3/P4: Worker giới hạn CORS theo danh sách nguồn HTTPS chính xác cho các API kiểm tra trạng thái và tìm kiếm chỉ đọc; kiểm thử nguồn bị từ chối và yêu cầu preflight. Tại thời điểm ghi nhận còn chờ CI và triển khai; tìm kiếm vẫn trả HTTP 503 cho đến khi tích hợp cơ sở dữ liệu.

P4: Giao diện gửi truy vấn ghép khách và du lịch một chiều đến Worker HTTPS đã cấu hình, hỗ trợ hủy yêu cầu, trạng thái đang tải và lỗi. Tại thời điểm ghi nhận, ghép hàng và khứ hồi còn chờ API hỗ trợ thể tích/ngày về. Từ chối phản hồi thành công có cấu trúc chưa thống nhất. Chưa mở đặt chỗ. Đã bổ sung kiểm thử; còn chờ CI và xác minh môi trường chính thức.

P3/P4 (2026-11-30): Giao diện và Worker đã truyền và xác thực thể tích hàng hóa, ngày về du lịch. Kiểm thử hồi quy bao gồm ràng buộc hợp lệ, không hợp lệ và hành vi từ chối an toàn HTTP 400/503. Tiêu chí nghiệm thu: CI máy chủ/giao diện/cơ sở dữ liệu đạt, tiếp theo là tìm kiếm dữ liệu thật bảo vệ quyền riêng tư, kết quả có kiểu dữ liệu xác định, kiểm thử đầu cuối trình duyệt và xác minh HTTP trên Cloudflare. Chưa mở đặt chỗ hoặc tồn ghế thật.

P3/P4 (2026-12-02): Hợp đồng kết quả tìm chuyến phiên bản 1 phía giao diện: HTTP 200 JSON {version:1,trips:[{id,service,departureTime,arrivalTime}]} với UUID, thời gian UTC đến giây, tối đa 100 chuyến. Phân biệt rỗng/lỗi, loại bỏ trường riêng tư, hủy yêu cầu cũ, hiển thị giờ Việt Nam; không hiển thị giá hoặc tồn ghế chưa xác minh, không mở đặt chuyến. Kiểm thử hồi quy bổ sung; chờ CI, RPC thực tế, kiểm thử trình duyệt và triển khai. Backend vẫn trả 503 cho đến khi có truy vấn an toàn.

P3 (2026-12-02): Xây dựng trước kết nối sau: bản nháp RPC PostGIS chỉ đọc theo danh mục địa danh và chuyến được phê duyệt công khai, kiểm tra 10km, chiều tuyến, ngày Việt Nam, tải trọng/thể tích và ghế theo cách bảo thủ; adapter Worker có công tắc SEARCH_ENABLED mặc định tắt, bí mật chỉ ở máy chủ, kiểm tra DTO và lỗi đóng an toàn. Chưa áp dụng migration hosted, chưa mở khứ hồi (trả 503 thay vì bỏ ngày về), chưa xác nhận giá hoặc tồn ghế theo đoạn cụ thể. CI và kiểm thử Supabase thực tế còn chờ.

P2 (2026-12-02): Bổ sung bản nháp giao dịch xác nhận ghép hàng hai bên, khóa đơn/chuyến, kiểm tra tuyến và sức chứa, trừ tải một lần, hủy bởi chủ hàng trước khi khởi hành và hoàn tải một lần, ghi sự kiện. RPC chỉ service_role; CI nội bộ kiểm tra phân quyền, từ chối vượt tải, gọi lại và hoàn tải. Chưa nghiệm thu đồng thời thực tế, chưa mở API ghi hoặc áp dụng hosted.

P2/P4: Xây dựng truy vấn tồn ghế theo đoạn và kiểm tra khứ hồi hai chiều từ lịch trình liên kết, địa danh công khai, ngày về Việt Nam, tài xế/xe đủ điều kiện và tồn ghế; bao xe chỉ báo khả năng khi cả hai xe còn toàn bộ ghế. Kiểm thử SQL chưa đồng nghĩa giữ ghế hai chiều nguyên tử. Chưa mở giao dịch, chưa nối adapter.

P2: RPC giữ/hủy hai đơn du lịch đã tạo sẵn trong một giao dịch, khóa hai chuyến theo UUID, dùng kiểm tra ghế/hành lý hiện hữu và hạn giữ chung; bao xe yêu cầu toàn bộ ghế cả hai chiều. Bổ sung kiểm thử rollback, gọi lại và phân quyền. Chưa tạo cặp đơn/giá, chưa có xác nhận hai chiều nguyên tử, chưa khóa việc gọi RPC đơn lẻ đối với cặp đơn; chưa nghiệm thu đa phiên hoặc mở production.

P4: RPC dashboard_summary_v1 trả số liệu theo vai trò đã xác minh trong database, giới hạn đơn/chuyến/giấy tờ theo chủ sở hữu; admin chỉ nhận tổng số. Thêm kiểm thử chặn giả vai trò, hồ sơ chưa xác minh và quyền client. Chưa gắn provider production, chưa có vai trò nhà xe riêng.

P2: Bản nháp cặp đơn khứ hồi có mã cặp và thành viên duy nhất, đăng ký có khóa chuyến/đơn, từ chối API đơn lẻ trên cặp, xác nhận cả hai chiều sau đồng ý của khách và tài xế tương ứng; kiểm thử hồi quy SQL. Chưa gắn route HTTP khứ hồi; RPC cấp thấp vẫn chỉ dành cho máy chủ tin cậy, còn cần kiểm thử đa phiên/khác tài xế/hết hạn và khóa quy trình gọi trực tiếp trước vận hành.

P2: Bổ sung RPC giữ/hủy bằng ID cặp, kiểm tra khách sở hữu cả hai đơn; RPC khứ hồi cấp thấp từ chối ghép hai đơn không thuộc cùng cặp đã đăng ký. Kiểm thử giữ, xác nhận, hủy lặp, cặp sai và quyền. Chưa gắn route HTTP hoặc adapter, chưa nghiệm thu đa phiên và vẫn cần ngăn mọi đường gọi trực tiếp RPC một chiều trước production.


P4 (2026-12-21): Bổ sung thao tác đổi nhanh điểm đi/điểm đến ngay trong form tìm chuyến, giữ nguyên nội dung hai trường và hủy kết quả tìm kiếm đang chạy để tránh hiển thị phản hồi của tuyến cũ. Kiểm thử E2E mobile 390px và trạng thái không tràn ngang. Đây chỉ là cải thiện UX; không thay thế API tìm chuyến thật, API vẫn đóng an toàn khi thiếu Supabase/RPC.


P4 (2026-12-21, nhánh fix/p4-search-timeout-guard-main-20261221): Siết hợp đồng phản hồi tìm chuyến: chỉ chấp nhận media type application/json chính xác (cho phép tham số charset), từ chối JSONP/JSON-seq/biến thể giả; phân loại timeout ở bước nhận HTTP và đọc JSON thành lỗi kết nối, không biến phản hồi đến muộn thành 503 hoặc dữ liệu hợp lệ. Bổ sung ba ca hồi quy. Chờ CI trên SHA PR; không thay đổi API production, không bật giao dịch.



P4 (2026-12-21): Siết kiểm tra health phía giao diện: chỉ nhận HTTP 200 với application/json chính xác; từ chối phản hồi đến sau timeout ở cả bước nhận HTTP và đọc JSON. Bổ sung kiểm thử phản hồi trễ và media type sai. Health chỉ phản ánh kết nối/dịch vụ/cơ sở dữ liệu, không thay thế xác thực hoặc xác nhận API nghiệp vụ; không mở giao dịch.

 
P4 (2026-12-21): Bổ sung kiểm tra đầu vào tìm chuyến trước khi gọi mạng: loại dịch vụ hợp lệ; ngày lịch ISO thực; điểm đi/đến không trùng sau chuẩn hóa Unicode tiếng Việt; giới hạn độ dài địa điểm; số khách nguyên 1–16; hàng hóa 0,1–10.000 kg và 0,01–100.000 m³; ngày về chỉ cho du lịch và không trước ngày đi. Đây là kiểm tra UX phía client, Worker vẫn phải xác thực độc lập. Không thay thế API/RLS và không mở giao dịch.


P4 (2026-12-21): CI frontend của nhánh xác thực đầu vào tìm chuyến phát hiện regex ngày/giờ và chuẩn hóa Unicode bị escape kép, khiến truy vấn hợp lệ bị từ chối. Đã sửa regex trên nhánh PR; kiểm thử CI phải chạy lại trên SHA mới. Không merge khi chưa có đủ frontend/backend/database/browser PASS.


## Kiểm toán trạng thái — 21/12/2026 17:55 UTC+7
- Main `8b726b1a67e75061fe4a452d008e0d5f70380125`: CI #160, browser #74 và GitHub Pages docs #48 đã hoàn tất thành công trên đúng SHA.
- PR #54 CI/browser thành công trên head `2852bf1a229b734da076bfedde1fc4d01f400690`, nhưng base cũ và GitHub báo dirty/non-mergeable; cần cập nhật nền và chạy lại.
- PR #56 chưa có CI được xác minh trên head `ba72f0d4a57e8c0ff32bb0d2d9342e8fd0d98dab`, base cũ và dirty/non-mergeable; chưa merge.
- Branch protection của main hiện tắt theo metadata GitHub; không tự thay đổi chính sách. Không merge nếu thiếu CI đúng SHA và điều kiện review.
- Chưa xác minh Cloudflare Pages, Workers, Supabase hosted; không mở giao dịch hoặc phát hành thương mại.


P4 (21/12/2026): Nâng trợ năng cho biểu mẫu bản nháp chuyến: liên kết lỗi xác thực của dịch vụ, tuyến, thời gian, sức chứa, loại hành trình, chiều về và điểm trung gian với điều khiển qua aria-invalid/aria-describedby; thông báo kết quả có role=status và aria-atomic. E2E mobile kiểm tra lỗi hai địa danh trùng được công bố cho cả hai trường và tự gỡ trạng thái lỗi sau khi sửa. Đây vẫn là bản nháp trong bộ nhớ, không lưu/gửi dữ liệu hoặc mở đăng chuyến. Chờ CI frontend/backend/database và Browser E2E trên đúng SHA PR.


P5 (21/12/2026): Chạy bộ E2E trên Chromium desktop/mobile và WebKit desktop/iPhone mô phỏng; không sử dụng apt --with-deps để tránh lỗi kho ngoài, không coi mô phỏng là nghiệm thu Safari trên thiết bị iOS thật.


P4 (21/12/2026): Loading có aria-live, lỗi dùng alert assertive, kết quả rỗng có status riêng; chuẩn hóa địa danh Unicode NFKC/NFD, dấu và khoảng trắng; unit test Unicode và E2E tuyến trùng/viewport 390px trên Chromium + WebKit. Kết quả API chỉ hiển thị khi DTO v1 hợp lệ; không dùng fixture thay dữ liệu thật.

P3/P4 (22/12/2026): Hợp đồng health phía giao diện chỉ chấp nhận sẵn sàng khi `service=xeghep247-api`, `status=ok`, `ready=true` và `database=ready`; phản hồi thiếu `ready`, mâu thuẫn hoặc degraded đều fail-closed. CI trước đó phát hiện thiếu điều kiện `ready=true`; đã sửa và bổ sung hồi quy trên PR #77, chờ CI mới. Chưa có kết nối Supabase hoặc triển khai production.


P4 (22/12/2026): Tăng cường kiểm tra điểm đi/đến trước khi gọi API: sau chuẩn hóa Unicode NFKC, mỗi địa điểm phải có ít nhất một ký tự chữ hoặc số; từ chối chuỗi chỉ chứa dấu câu/ký hiệu để tránh truy vấn vô nghĩa. Bổ sung kiểm thử hồi quy, không thay đổi hợp đồng API hoặc dữ liệu production. Chờ CI trên PR; không mở giao dịch.


P3/P4 (22/12/2026): Đồng bộ kiểm tra địa danh ở Worker với giao diện: từ chối điểm đi/đến chỉ gồm dấu câu hoặc ký hiệu sau chuẩn hóa Unicode NFKC; giữ nguyên địa danh có chữ/số Unicode. Bổ sung kiểm thử HTTP 400 và bảo đảm không gọi provider khi đầu vào sai. Đây là kiểm tra biên API, không thay thế truy vấn PostGIS/RLS hoặc cấu hình Supabase; chưa mở tìm kiếm production.
