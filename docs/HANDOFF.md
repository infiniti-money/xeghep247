# Bàn giao phát triển XeGhép247

## Phiên sửa health readiness — 21/12/2026 (UTC+7)
- Nền `main`: `33f40d5190d29998a544347afe50bfbd0c8ef92f`.
- Nhánh: `fix/health-readiness-explicit-20261221`.
- Thay đổi: `backend/src/index.ts` không còn báo `status: ok` khi database chưa cấu hình; phản hồi `status: degraded`, `ready: false`, `database: not_configured`.
- Hồi quy: `backend/tests/search.test.mjs` xác minh HTTP 200 của endpoint health không bị hiểu là sẵn sàng, cùng các trường service/database/cache-control.
- Commit: `94e1d3a6b51bfb52724b223d161237afd7aa417a` (mã nguồn), `590bb22b22b50e831e67a18f5fa0a7ae2ff45e91` (test).
- Chưa chạy test cục bộ qua GitHub connector; chờ CI trên PR. Chưa merge/deploy. Đây không phải health probe kết nối database; cần cấu hình Supabase và kiểm tra kết nối thật trước khi báo ready.
- Rollback: revert PR nếu hợp đồng health gây regression cho consumer; không thay schema, secret, RLS hoặc dữ liệu production.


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


## Kiểm tra tự động — 21/12/2026 17:55 UTC+7
- Đã đọc lại nhánh `main`, PR đang mở, CI, `docs/ROADMAP.md`, `docs/BLOCKERS.md` và tài liệu bàn giao trước khi chọn việc; `AGENTS.md` không tồn tại ở thư mục gốc (GitHub trả 404).
- Main hiện tại: `8b726b1a67e75061fe4a452d008e0d5f70380125` — `P4: Xác thực đầu vào tìm chuyến`.
- CI main trên đúng SHA: workflow CI #160 (run `50776362506`), kiểm thử trình duyệt #74 (run `50776362416`) và GitHub Pages documentation #48 (run `50776362424`) đều completed/success. Combined status API không có status context riêng; kết luận dựa trên workflow runs nêu trên.
- PR #54 — `2852bf1a229b734da076bfedde1fc4d01f400690`: CI #151 và browser #65 completed/success trên đúng head. Tuy nhiên base SHA cũ `ad4e4374fd3873c312a7307eb5b901d0aed9ee44`, GitHub báo `mergeable=false`, `mergeable_state=dirty`; chưa merge.
- PR #56 — `ba72f0d4a57e8c0ff32bb0d2d9342e8fd0d98dab`: chưa tìm thấy workflow run hoặc status trên đúng head; base SHA cũng cũ `ad4e4374fd3873c312a7307eb5b901d0aed9ee44`, GitHub báo không mergeable/dirty; chưa merge.
- PR #44 và #40 còn mở, phụ thuộc API/DB/Auth/RLS chưa nghiệm thu; không tự merge.
- Kiểm tra branch metadata cho thấy `main` hiện không bật branch protection và required checks đang tắt. Không thay đổi cấu hình bảo vệ; quy trình dự án vẫn chỉ cho merge khi CI đúng SHA và các điều kiện review/merge hợp lệ.
- URL Cloudflare Pages/Workers và Supabase production chưa được xác minh; không triển khai hoặc mở giao dịch. Không phát hành v0.1.0.
- Hướng xử lý: cập nhật/rebase PR #54 và #56 trên main mới bằng nhánh an toàn, chạy lại CI; ưu tiên tiếp theo là P4 API thật chỉ sau khi có cấu hình Supabase/Worker, auth và RPC được nghiệm thu.


## Bàn giao P4 — Trợ năng lỗi biểu mẫu bản nháp chuyến (21/12/2026, UTC+7)
- Main nền đã xác minh: 7db79bae6ce63d65760266bbba0431ace1ee9553.
- Nhánh: feat/p4-trip-draft-field-accessibility-20261221.
- Đã cập nhật frontend/src/app/trip-draft-form.tsx: ánh xạ lỗi theo nhóm trường qua aria-invalid và aria-describedby; vùng kết quả xác thực dùng role=status, aria-live=polite, aria-atomic=true.
- Đã cập nhật frontend/e2e/trip-draft-stops.spec.ts: bổ sung kiểm tra mobile 390px khi điểm đi/đến trùng, cả hai trường nhận mô tả lỗi truy cập được và trạng thái lỗi được gỡ sau khi sửa. Giữ kiểm tra giới hạn 8 điểm trung gian và chặn mọi yêu cầu ghi.
- Đã cập nhật docs/UI-ROADMAP.md và docs/ROADMAP.md với tiêu chí nghiệm thu.
- Các commit trên nhánh: 11341cd2e377a4981bd4aa99e7f5fda7042497c5 (component), 65d31afc49b5ae90080877a79ab59ae2d894c5f5 (E2E), tiếp theo là các commit tài liệu.
- Chưa chạy test cục bộ trong môi trường connector; cần CI frontend/backend/database và Browser E2E trên đúng head SHA. Không kết luận PASS, không merge trước khi checks đạt.
- Không thay đổi API/Auth/RLS/database, không dùng fixture production, không gửi giao dịch và không triển khai.
- Khôi phục: revert PR nếu E2E hoặc accessibility regression phát hiện lỗi.


## P5 — WebKit E2E trên main mới (21/12/2026)
- Nền: abc6c63b92c69a75dc9c9d09170e4672c2ea22d2; nhánh: test/p5-webkit-e2e-current-main-20261221.
- Bổ sung project WebKit desktop và iPhone 13 mô phỏng, giữ nguyên Chromium desktop/mobile.
- Cài browser binary bằng Playwright, không gọi apt --with-deps (đã từng lỗi HTTP 403 từ kho Microsoft).
- Chờ CI và E2E trên đúng SHA. WebKit mô phỏng không thay thế Safari/iOS thiết bị thật.


## P4 — Trạng thái tìm chuyến và responsive (21/12/2026)
- Nhánh: feat/p4-search-feedback-webkit-main-20261221; tạo từ main sau khi PR #65 WebKit được hợp nhất.
- Loading được công bố bằng aria-live; lỗi dùng role=alert; empty state giữ status riêng.
- Chuẩn hóa địa danh UI theo Unicode NFKC/NFD, dấu tiếng Việt và khoảng trắng Unicode; không sửa chuỗi người dùng nhập.
- Unit test Unicode và E2E tuyến trùng/viewport 390px; workflow main hiện chạy Chromium/WebKit desktop + mobile.
- Không bật production hoặc giao dịch; API search cần Supabase RPC/danh mục công khai được nghiệm thu.


## P3 — Supabase Auth và RLS: xử lý JWT bị thu hồi giữa hai bước (21/12/2026)
- Nền main: 785c3969dfb7f16c3ce5116292ac4ac4174b67f8.
- Nhánh: fix/p3-supabase-auth-profile-failclosed-main-20261221.
- Nếu JWT bị thu hồi hoặc RLS từ chối khi đọc hồ sơ sau bước Auth, trả về danh tính không hợp lệ (401/403), không chuyển thành lỗi hệ thống 503.
- Chỉ chấp nhận Content-Type application/json chính xác, có thể kèm charset; từ chối JSONP.
- Bổ sung unit tests cho JWT bị thu hồi, RLS 403 và Content-Type giả.
- Không nới RLS, không thêm quyền, không chạy migration hosted, không bật production.


## P2 — Kiểm thử đồng thời xác nhận ghép hàng (21/12/2026)
- Nhánh: test/p2-cargo-concurrent-main-20261221; tạo trực tiếp từ main sau khi PR #72 Auth/RLS được hợp nhất.
- Hai phiên PostgreSQL độc lập cùng xác nhận hai đơn 70 kg / 1,5 m³ trên chuyến có tải 100 kg / 2 m³.
- Kỳ vọng đúng một giao dịch thành công; tồn tải còn 30 kg / 0,5 m³, một đơn matched và một event cargo_matched.
- Gắn script vào CI database; chỉ kiểm thử, không thay đổi nghiệp vụ hoặc dữ liệu production.

## Bổ sung kiểm thử hợp đồng health giao diện — 22/12/2026 (UTC+7)
- Nền: PR #77, nhánh `fix/health-readiness-explicit-20261221`.
- Commit kiểm thử: `605bb4e7fb58727a9f46d0ad490bb02b0da64252`.
- Bổ sung hồi quy frontend xác minh phản hồi Worker `status: degraded`, `ready: false`, `database: not_configured` không bao giờ được hiểu là API/database sẵn sàng; thêm các tổ hợp trạng thái mâu thuẫn để bảo đảm fail-closed.
- Tệp: `frontend/tests/api-health.test.mjs`.
- Chưa có workflow run được GitHub trả về trên SHA mới tại thời điểm kiểm tra; không tự nhận test đã chạy. Không thay đổi logic production, cấu hình, dữ liệu hoặc giao dịch.
- Tiếp theo: xác minh CI và Browser E2E trên head SHA mới; chỉ xem xét merge sau khi các kiểm tra bắt buộc thành công và PR được đưa khỏi Draft theo đúng quy trình review.


## Sửa lỗi CI readiness — 22/12/2026 (UTC+7)
- PR #77, nhánh `fix/health-readiness-explicit-20261221`, nền main `33f40d5190d29998a544347afe50bfbd0c8ef92f`.
- CI run 50853010073 và lần trước 50852947082 đều xác nhận frontend thất bại tại `frontend/tests/api-health.test.mjs:53`: phản hồi `status: ok`, `database: ready` nhưng thiếu `ready: true` vẫn bị phân loại là `ready`.
- Đã sửa `frontend/src/app/api-health.mjs` yêu cầu đồng thời `service=xeghep247-api`, `status=ok`, `ready=true` và `database=ready`; thiếu cờ readiness tường minh sẽ fail-closed.
- Cập nhật hồi quy: chỉ fixture có `ready: true` mới được phân loại sẵn sàng; thêm ca thiếu cờ `ready` và cập nhật các fixture timeout/content-type.
- Commit: `14a221d5962a129d96100cc2a3da19fbadc33be4` (logic); `b2138cb3061139ae44434fad3db0a105fb0cc75c` (test).
- Chưa có kết quả CI trên SHA mới tại thời điểm ghi; không tuyên bố PASS. Browser E2E trước đó thành công trên SHA cũ không thay thế CI frontend.
- Không thay đổi endpoint Worker, Supabase, secrets, RLS, dữ liệu hoặc giao dịch. Chỉ báo sẵn sàng khi health contract xác nhận đầy đủ.


## Phiên siết kiểm tra địa điểm tìm chuyến — 22/12/2026 (UTC+7)
- Nền main: `d76fce12ba694c59656353ebbf742a19c65001a2`.
- Nhánh: `fix/p4-search-place-token-validation-20261222`.
- Thay đổi: `frontend/src/app/trip-search.mjs` từ chối điểm đi/đến chỉ gồm dấu câu hoặc ký hiệu; kiểm tra token chữ/số sau chuẩn hóa Unicode NFKC. Không thay đổi API, dữ liệu, xác thực hoặc giao dịch.
- Hồi quy: `frontend/tests/trip-search.test.mjs` thêm ca điểm đi `---` và điểm đến `!!!`; đảm bảo không phát sinh request mạng khi dữ liệu sai.
- Chưa có kết quả CI tại thời điểm tạo nhánh; không tuyên bố PASS. Chỉ xem xét merge sau khi CI đúng SHA đạt, đủ review và GitHub cho phép.
- Rollback: revert PR riêng nếu phát hiện địa danh hợp lệ bị từ chối.


## P3 — Đồng bộ xác thực địa danh ở Worker (22/12/2026, UTC+7)
- Nền main đã xác minh sau PR #79: `318a23ca8881b96952e38e5ad40704bf631c01eb`.
- Nhánh: `fix/p3-worker-search-place-token-validation-20261222`.
- `backend/src/search.ts`: bổ sung kiểm tra có ít nhất một ký tự chữ/số Unicode sau NFKC cho cả điểm đi và điểm đến; giữ giới hạn độ dài và so sánh địa danh đã chuẩn hóa.
- `backend/tests/search.test.mjs`: bổ sung ca dấu câu ASCII/Unicode, chữ số fullwidth, và HTTP 400 khi địa điểm sai.
- Cập nhật `docs/ROADMAP.md`. Chưa chạy test cục bộ trong connector; phải chờ CI backend/frontend/database và browser trên đúng head SHA. Không tuyên bố PASS, không merge trước CI.
- Không thay schema, RPC, RLS, secrets hoặc dữ liệu production; tìm kiếm thật vẫn đóng an toàn nếu Supabase chưa cấu hình.
- Rollback: revert PR nếu địa danh hợp lệ bị từ chối.
