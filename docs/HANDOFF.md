# Bàn giao phát triển XeGhép247

## Phiên làm việc — 21/12/2026 (UTC+7)

### Trạng thái nền
- Repository: `infiniti-money/xeghep247`
- Nhánh nền đã xác minh qua lịch sử commit: `main` tại `f15842626cce5dfb8910acd9572164b3529e628d`.
- Roadmap: `docs/ROADMAP.md`; blockers: `docs/BLOCKERS.md`.
- Không có `docs/HANDOFF.md` trước phiên này.

### Thay đổi đã tích hợp
1. PR #51 — P4 trợ năng biểu mẫu đăng hàng:
   - Head: `2e02f688e2b95982625ad3b5cfc7e006688f6c38`.
   - CI workflow 50725203023: database, backend, frontend đều `success`.
   - Browser workflow 50725202978: job browser `success`.
   - Đã squash merge; merge commit: `18960d308e7ced8dc599a68714910735d9826120`.
   - Thay đổi: liên kết lỗi tuyến/thời gian/sức chứa/loại hàng với trường nhập qua `aria-invalid` và `aria-describedby`; giữ giao dịch ở trạng thái khóa khi API thật chưa sẵn sàng.
2. PR #46 — P2 bất biến cặp khứ hồi PostgreSQL:
   - Head: `92c205493b8a40080a049fa68e4f973e914896a7`.
   - CI workflow 50038269581: backend, frontend, database đều `success`; bước kiểm thử đa phiên khứ hồi `success`.
   - Browser workflow 50038269592: job browser `success`.
   - Đã squash merge; merge commit: `f15842626cce5dfb8910acd9572164b3529e628d`.
   - Chưa chạy migration production, chưa bật lịch dọn hết hạn và chưa mở giao dịch thật.

### PR còn mở cần xử lý
- PR #47 — kiểm tra phản hồi và thời hạn tìm chuyến, head `a095e9ae6a788e6a6cd9d8c714255c116a15c39f`; CI 49379239709 và browser 49379239771 đã success trên head cũ, nhưng base là SHA trước hai lần merge. Cần cập nhật/rebase theo quy trình repo và chạy lại CI trên head mới trước khi cân nhắc merge.
- PR #49 — chuẩn hóa địa danh hàng; Draft.
- PR #50 — kiểm ranh giới bản nháp chuyến du lịch; Draft.
- PR #48 — kiểm metadata Pages; Draft.
- PR #45 — E2E WebKit/iPhone mô phỏng.
- PR #44 — tạo đơn từ báo giá VND.
- PR #40 — adapter dashboard theo vai trò.

### Kiểm tra sau merge và giới hạn
- Lịch sử commit mới nhất được GitHub trả về: `f15842626cce5dfb8910acd9572164b3529e628d`.
- Chưa có workflow push/main được trả về cho SHA merge khi kiểm tra; không kết luận CI main đã đạt.
- Chưa xác minh URL Cloudflare Pages, Supabase/Workers production hoặc HTTP deploy.
- Blockers hiện hữu trong `docs/BLOCKERS.md`: cấu hình free tier, secrets phía máy chủ, dữ liệu địa danh được phép công khai, API/Auth/RLS và xác minh pháp lý/vận hành.
- Không bật billing, không triển khai demo công khai, không phát hành v0.1.0.

### Bước tiếp theo
1. Kiểm tra CI main sau merge #46/#51 và xác nhận SHA triển khai nếu có.
2. Cập nhật PR #47 trên nền main mới; chạy lại required CI đúng head SHA.
3. Tiếp tục P4 độc lập: kiểm thử trợ năng/luồng tìm chuyến với trạng thái loading, lỗi, rỗng; không hiển thị fixture như dữ liệu thật và không cho gửi giao dịch khi API chưa sẵn sàng.
4. Chỉ merge PR #47 khi required CI, review và branch protection đều cho phép.

### Khôi phục
- Hai PR được squash merge riêng. Nếu phát hiện hồi quy, tạo PR revert riêng cho merge commit tương ứng; không force-push hoặc sửa lịch sử.
- Không áp dụng migration production trong phiên này.


## Phiên phát triển P4 — 21/12/2026 (UTC+7)
- Nhánh: `feat/p4-doi-chieu-tim-chuyen-mobile-20261221`, nền `2a8488fbc372d27be6c6bbb0e34939471eb5b79b`.
- Thay đổi: thêm nút đổi điểm đi/đến có nhãn trợ năng; reset/hủy truy vấn cũ sau khi đổi tuyến; thêm E2E viewport 390px xác minh hai giá trị hoán đổi và không tràn ngang.
- Phạm vi an toàn: chỉ thay đổi UX tìm chuyến, không gửi giao dịch, không thêm fixture production, không bật API/secret hoặc triển khai.
- Chờ CI đúng head SHA và review trước khi merge.
- Tiếp theo: nối API search chỉ sau khi có Supabase RPC và danh mục địa danh công khai được nghiệm thu; hỗ trợ khứ hồi chỉ khi truy vấn hai chiều nguyên tử đã có.


## Bàn giao P4 — 21/12/2026 (UTC+7)
- Nhánh: `fix/p4-search-timeout-guard-main-20261221`, nền `ad4e4374fd3873c312a7307eb5b901d0aed9ee44`.
- Thay đổi: `frontend/src/app/trip-search.mjs` chỉ nhận `application/json` chính xác (có thể có `charset`), phân biệt timeout trong lúc chờ phản hồi và lúc đọc JSON; phản hồi HTTP đến sau timeout không được coi là trạng thái nghiệp vụ 503.
- Kiểm thử mới: từ chối `application/jsonp`, `application/json-seq`, `application/json-invalid`; chấp nhận `application/json; charset=utf-8`; kiểm tra timeout ở cả hai giai đoạn.
- Chưa có kết quả CI cho nhánh này tại thời điểm bàn giao; phải kiểm tra Node test và workflow đúng head SHA trước khi merge.
- Không kết nối Supabase/Cloudflare production, không thay đổi dữ liệu hoặc mở giao dịch.



## Bàn giao P4 — Kiểm tra health API an toàn khi timeout (21/12/2026, UTC+7)
- Nhánh: `fix/p4-health-timeout-json-guard-20261221`; nền main `fc45b4d7fb6c6b3db9a2f3ab82cb253db4f934b4`.
- Thay đổi: chỉ chấp nhận HTTP 200 và media type `application/json` chính xác (có thể có tham số); không báo API sẵn sàng nếu timer đã hết hạn trước/sau khi đọc JSON.
- Kiểm thử mới: phản hồi JSON đến muộn, content-type HTML/JSONP/JSON-seq, timeout trong lúc đọc JSON.
- Giới hạn: health không xác nhận auth, RPC, quyền dữ liệu hoặc giao dịch; không bật API production.
- Kiểm thử CI sẽ chạy trên SHA PR; chỉ merge khi toàn bộ required checks và review đạt.

 
## Bàn giao P4 — Kiểm tra hợp đồng đầu vào tìm chuyến (21/12/2026, UTC+7)
- Nhánh: `fix/p4-search-input-contract-20261221`, nền main `56f110e2341caa7e40376d65409fb030a052e580`.
- Thay đổi dự kiến: kiểm tra service, ngày lịch thực, địa điểm không trùng sau chuẩn hóa Unicode, độ dài địa điểm, số hành khách nguyên 1–16, giới hạn kg/m³ và ngày về du lịch trước khi gửi request.
- Kiểm thử hồi quy: đầu vào sai không được gọi mạng; ca hợp lệ tiếp tục tới adapter để nhận trạng thái API.
- Giới hạn: kiểm tra phía client chỉ cải thiện UX; Worker/database phải xác thực độc lập. Không bật API production, không dùng fixture làm dữ liệu thật, không mở giao dịch.
- CI sẽ được đánh giá trên đúng SHA PR; chưa có kết quả trước khi workflow hoàn tất.


## Sửa lỗi CI P4 — biểu thức chính quy bị escape kép (21/12/2026, UTC+7)
- CI frontend trên SHA `0a657d42b2a6148cedfe591a9f953de057b8f71e` thất bại: 13/62 kiểm thử; nguyên nhân xác minh từ log là regex ngày/giờ, Unicode và khoảng trắng chứa hai dấu gạch chéo ngược nên mọi truy vấn hợp lệ bị trả `invalid`.
- Đã sửa trực tiếp trên nhánh `fix/p4-search-input-contract-20261221`: commit `2f0be731fad294ea97c0d27db4e7950cfa8ec997`, thu gọn escape về regex JavaScript đúng.
- Đã giữ nguyên các giới hạn validation; chưa kết luận CI đạt. Chờ workflow chạy lại trên SHA mới, kiểm tra đủ frontend/backend/database/browser trước khi cân nhắc merge.
- Không thay đổi API, dữ liệu production, secrets hoặc trạng thái triển khai.

## Bàn giao P4 — Thông báo trạng thái tìm chuyến (21/12/2026, UTC+7)
- Nhánh: `feat/p4-search-status-accessibility-20261221`, tạo từ main SHA `8b726b1a67e75061fe4a452d008e0d5f70380125`.
- Thay đổi: thêm `frontend/src/app/search-status.mjs` và khai báo TypeScript; thay bảng thông báo nội tuyến trong `page.tsx` bằng hàm dùng chung. Trạng thái không nhận diện luôn có thông báo dự phòng; hủy không tạo cảnh báo thừa.
- Kiểm thử mới: `frontend/tests/search-status.test.mjs` bao phủ các trạng thái API, trạng thái hủy, giá trị sai kiểu và trạng thái tương lai.
- Tài liệu cập nhật: `docs/ROADMAP.md`, `docs/UI-ROADMAP.md`, `docs/HANDOFF.md`.
- Chưa chạy test cục bộ trong môi trường này; CI PR cần xác minh frontend/backend/database và browser trên đúng head SHA. Không merge trước khi có kết quả thực và điều kiện GitHub cho phép.
- Không thay đổi API, auth, dữ liệu production, secrets, cấu hình triển khai hoặc khả năng gửi giao dịch. Khôi phục bằng revert PR riêng nếu phát hiện hồi quy.


## Sửa hồi quy CI P4 — 21/12/2026 (UTC+7)
- PR #60, head trước sửa `103fc25a35484ad49929f048870cf45aae2bbc6e`: CI frontend thất bại 1/64 test do `production-safety.test.mjs` còn dò chuỗi thông báo trực tiếp trong `page.tsx` sau khi thông báo đã được tách sang module `search-status.mjs`.
- Log job frontend xác nhận backend và database thành công, Browser E2E thành công; lỗi duy nhất được xác định là assertion cũ trong kiểm thử an toàn UI.
- Đã sửa kiểm thử để xác minh UI gọi `searchStatusMessage` và kiểm tra thông báo qua module dùng chung, giữ nguyên các kiểm tra fail-closed và không gửi giao dịch.
- Commit sửa: `f205af90e7c0ab8d856a0453d791888b2ce0078e`. Chờ CI mới chạy trên head SHA mới; chưa merge.


## Sửa hồi quy CI P4 — PR #60 (21/12/2026, UTC+7)
- Main nền: `8b726b1a67e75061fe4a452d008e0d5f70380125`; nhánh `feat/p4-search-status-accessibility-20261221`.
- CI run `50805922576` thất bại duy nhất ở frontend test `public UI fails closed before backend integration`: assertion mong chuỗi thông báo cũ `chưa thể xác minh dữ liệu chuyến từ máy chủ`, trong khi module trả câu chữ mới `Máy chủ trả về dữ liệu chưa đúng định dạng; chưa thể xác minh chuyến.` Backend và database thành công; Browser E2E run `50805922553` thành công.
- Đã sửa test chuyển sang kiểm tra câu chữ hiện hành và dùng `includes` cho các assertion cấu trúc; không thay đổi logic runtime.
- Các commit sửa test: `be976921a166879791a197598021d5f000fbf127`, sau đó chuẩn hóa assertion tại `aa28dfb54cc21e93d23472cbef27e560c7151a0b`.
- Head PR hiện tại: `aa28dfb54cc21e93d23472cbef27e560c7151a0b`. Chưa có workflow run được GitHub trả về cho SHA này tại thời điểm ghi nhận; không kết luận PASS.
- Tiếp theo: chờ CI frontend/backend/database và Browser E2E trên đúng SHA; chỉ cân nhắc merge khi checks đạt và GitHub xác nhận mergeable.
