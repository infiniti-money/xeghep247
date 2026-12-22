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


## P4 — Bản nháp phương tiện và sơ đồ ghế (21/12/2026, UTC+7)
- Repository: `infiniti-money/xeghep247`; nhánh `feat/p4-vehicle-layout-draft-20261221`; nền `main` SHA `33f40d5190d29998a544347afe50bfbd0c8ef92f`.
- Phạm vi: bổ sung sơ đồ tham khảo cho ô tô 4 chỗ, xe 7 chỗ, xe 16 chỗ và limousine 9 chỗ; giới hạn số ghế khai thác theo loại xe; hiển thị bản xem trước có nhãn trợ năng trong biểu mẫu đăng chuyến.
- Tệp: `frontend/src/app/vehicle-layout.mjs`, `frontend/src/app/trip-draft.mjs`, `frontend/src/app/trip-draft.d.mts`, `frontend/src/app/trip-draft-form.tsx`, `frontend/src/app/globals.css`, `frontend/tests/vehicle-layout.test.mjs`, `frontend/tests/trip-draft.test.mjs`, `frontend/e2e/vehicle-layout.spec.ts`.
- Ràng buộc: sơ đồ là minh họa, không đại diện xe/tồn ghế thực; không tích hợp API, không lưu bản nháp, không tạo giao dịch hoặc triển khai production.
- Kiểm thử được thêm: model sơ đồ bốn loại xe, giới hạn số ghế, loại xe không hợp lệ, E2E đổi limousine/9 ghế, từ chối 10 ghế và viewport 390px. Chưa chạy trong sandbox cục bộ; cần CI frontend/backend/database và Browser E2E trên đúng head SHA.
- PR: tạo Draft sau khi kiểm tra diff; chỉ chuyển sẵn sàng khi CI và rà soát diff đạt. Không merge khi thiếu điều kiện.
- Khôi phục: revert PR riêng nếu phát hiện hồi quy; không sửa lịch sử hoặc ghi đè main.


## P4.2–P4.8 — Hoàn thiện UI trước API (21/12/2026, UTC+7)
- PR đang tiếp tục: #76, nhánh `feat/p4-vehicle-layout-draft-20261221`, head tại thời điểm bắt đầu `fe43758a6c9cc18bcd021e2421835c3a956e996d`.
- Log CI xác nhận 68/68 unit test pass; build TypeScript thất bại do thiếu declaration cho `vehicle-layout.mjs` (callback `rows.map` implicit any). Browser build gặp cùng lỗi.
- Bản sửa: thêm khai báo kiểu `vehicle-layout.d.mts`; mở rộng bản nháp du lịch có loại xe chiều về; kiểm tra loại xe chiều về hợp lệ; mở rộng khu vực quản lý theo vai trò cho hành khách/chủ hàng/tài xế-nhà xe/admin, tất cả hành động dữ liệu chưa kết nối đều khóa.
- Phạm vi P4.2: chi tiết chuyến và chọn ghế theo đoạn tiếp tục chỉ dùng DTO API đã xác minh; không có dữ liệu thì hiển thị chưa sẵn sàng, không tạo ghế giả.
- P4.9/P4.10: cần CI Chromium/WebKit và static export/HTTP smoke trên head mới; chưa tuyên bố nghiệm thu.
- Không tích hợp API, không dùng dữ liệu fixture làm production, không mở giao dịch hoặc deploy.


## Bổ sung P4.1–P4.10 — 21/12/2026 (UTC+7)
- Sửa lỗi CI đã xác minh: TypeScript không suy luận kiểu `rows.map` của `vehicle-layout.mjs`; bổ sung `vehicle-layout.d.mts` để mô tả kiểu ghế/row và loại xe.
- Bản nháp du lịch bổ sung loại xe chiều về riêng khi chọn khứ hồi; validation từ chối loại xe chiều về không hợp lệ.
- Dashboard theo vai trò bổ sung các khu vực hành khách, chủ hàng, tài xế/nhà xe và admin. Các thẻ danh sách/giấy tờ/lịch sử chỉ thể hiện trạng thái chưa có API và khóa thao tác; không sinh dữ liệu.
- E2E bổ sung kiểm tra luồng du lịch nhiều điểm/khứ hồi/xe chiều về, chuyển đổi 3 dịch vụ và responsive desktop/mobile. Cần xác minh CI sau các commit mới.
- P4.2 vẫn dùng dữ liệu lịch trình/tồn ghế do API trả về; khi thiếu dữ liệu chi tiết thì không hiển thị ghế mẫu. Không tích hợp API trong lượt này.



## Tiến độ tiếp theo P4 — 21/12/2026 (UTC+7)
- Browser workflow #124 (run `50837193580`) trên SHA `841fc91080cdea4d10849d610ebe435da16b19cd`: static export build pass; 52 E2E pass, 8 fail.
- Nguyên nhân 8 fail đã khoanh vùng: hai test độc lập × bốn browser projects. Test điểm dừng dùng 100 ghế nhưng xe mặc định chỉ 7 chỗ; test du lịch kiểm tra nút nav “Đăng chuyến” thay vì nút submit trong panel. Không có lỗi cài Chromium/WebKit.
- Đã sửa hai test để dùng xe 16 chỗ/16 ghế và scope đúng nút submit. Rerun lần đầu đã được kích hoạt; kết quả phải được kiểm tra trước khi chốt.
- Đã cập nhật TripDetailPanel: trạng thái chọn chặng, tải tồn ghế, DTO không hợp lệ/không có dữ liệu, danh sách ghế rỗng; chú giải ghế còn chỗ/đã có người/đang chọn; không giữ chỗ.
- Đã cập nhật DashboardPanel cho tài xế: khu vực quản lý phương tiện và hồ sơ đăng ký xe, bảo hiểm, đăng kiểm, giấy phép lái xe; dữ liệu chưa có API hiển thị rỗng, upload/chỉnh sửa khóa.
- Đã bổ sung CSS responsive cho sơ đồ ghế và thẻ phương tiện/giấy tờ.
- Đã tăng cường static-export E2E: root 200, stylesheet/script có MIME CSS/JavaScript và body không rỗng.
- Các commit sửa UI/test tiếp tục chạy CI tự động trên head mới; chưa xác nhận Browser workflow mới pass. Không merge, không tích hợp API, không deploy, không release.
- Giới hạn cần ghi nhận: model hiện tại chỉ có role driver, chưa có role nhà xe riêng. Không cấp quyền nhà xe bằng suy đoán; cần quyết định mô hình role và API phân quyền trước tích hợp.



## Bàn giao kết quả P4 — 21/12/2026 (UTC+7)
- Head kiểm thử: `302dcef053a76c990bcbee38740c68035c32fcea`.
- CI run `50840414893`: frontend, backend, database đều `success`.
- Browser run `50840414903`: `success`; 72/72 E2E pass trên Chromium desktop/mobile và WebKit desktop/mobile.
- Static export build pass; E2E xác minh root HTTP 200, CSS/JS HTTP 200, MIME đúng và body asset không rỗng.
- Responsive 390/768/1440px; forced-colors, reduced-motion, keyboard/focus-visible pass.
- Dashboard preview bốn vai trò: hành khách, chủ hàng, tài xế/nhà xe, quản trị; dữ liệu rỗng, không cấp quyền, thao tác ghi bị khóa. Mô hình tài khoản hiện chỉ có role driver, chưa có role nhà xe độc lập.
- Trip detail/seat map: chọn đoạn theo thứ tự, trạng thái chưa chọn/loading/empty, danh sách ghế rỗng và DTO sai chuyến/sai chặng được kiểm tra; không giữ chỗ hoặc sinh dữ liệu giả.
- E2E ban đầu 52 pass/8 fail đã được sửa: cấu hình số ghế test không khớp xe mặc định và locator nhầm nút điều hướng. Kết quả cuối 72/72 pass.
- PR #76 vẫn Draft; chưa merge. Chưa tích hợp API, chưa deploy Cloudflare Pages, chưa release.
- UI gate P4.1–P4.10 đạt trong phạm vi test tự động. Còn kiểm thử screen reader/WCAG thủ công, Safari trên thiết bị iOS thật, Auth/RLS, API thật, quyền nhà xe và tài liệu private.
- Bước tiếp theo sau khi chủ dự án duyệt UI: thiết kế role nhà xe và policy tài liệu; sau đó mới nối API đọc lịch trình/tồn ghế và dashboard. Không mở giao dịch cho đến khi concurrency/RLS được nghiệm thu.



## Xác nhận cuối sau fix race WebKit — 21/12/2026
- Một lần kiểm tra trên docs head trước đó phát hiện một lỗi flaky ở test đổi điểm đi/đến: WebKit desktop nhận state cũ khi hai lần nhập và click xảy ra sát nhau.
- Sửa page.tsx: giữ ref đồng bộ cho origin/destination ngay tại onChange; thao tác đổi chiều đọc ref mới nhất rồi cập nhật cả hai state.
- Sửa route-swap.spec.ts: chờ từng input có giá trị đúng trước khi click đổi chiều.
- Head đã xác nhận: 711c8ed1a52d066faa87e782b501f68d4db30874; CI frontend/backend/database pass (run 50841794900); Browser CI pass (run 50841794658), 72/72 E2E.
- Không merge/deploy/release; PR #76 tiếp tục Draft.



## Giai đoạn API sau UI — 21/12/2026
- UI P4.1–P4.10 đã nghiệm thu trước khi mở API. API read integration hiện ở nhánh PR #76, chưa deploy.
- Thêm backend/src/supabase-read.ts: Supabase RPC adapter cho trip_detail_v1, available_trip_seats_v1 và dashboard_summary_v1; giới hạn HTTPS project host, secret key server-side, timeout 3.5s, JSON content-type, fail-closed và DTO ghế chuẩn hóa.
- Worker mặc định tự tạo detail/dashboard provider từ SUPABASE_URL + SUPABASE_SECRET_KEY. Không truyền secret sang client.
- Thêm trip_detail_v1 vào tourism_availability.sql: chỉ đọc chuyến công khai, driver đã xác minh, điểm dừng lấy từ trip_public_stops/search_places, không trả địa chỉ riêng. Thu hồi quyền public/anon/authenticated; chỉ service_role được gọi.
- Kiểm thử SQL xác minh chi tiết công khai, không lộ địa chỉ riêng, chuyến chưa công bố trả null và quyền RPC không mở cho authenticated.
- Thêm frontend/src/app/supabase-session.mjs: đăng nhập/đăng xuất Supabase Auth bằng publishable key; token ở memory only. AccountPanel đã nối session provider và API base. Đăng ký cố ý bị khóa vì chưa có provisioning hồ sơ/role an toàn.
- CI head 255f0ec72021497da37ca01cf6fb4d8769898690: frontend/backend/database pass; 73 frontend unit tests pass; backend 59 tests pass; Browser CI 72/72 E2E pass.
- Chưa áp dụng migration lên Supabase hosted, chưa cấu hình secret/public env trên Cloudflare Pages/Workers, chưa deploy. PR #76 vẫn Draft.
- API còn mở: tìm du lịch khứ hồi (hiện fail-closed nếu returnDate), dashboard danh sách phương tiện/giấy tờ, signed URL tài liệu private, role nhà xe riêng và profile provisioning. Cần hoàn tất local Supabase migration + test trước khi xin quyền triển khai hosted.


## P4 — Tối ưu hộp thoại, cuộn và thao tác cảm ứng iPhone (22/12/2026, UTC+7)
- Nhánh: `feat/p4-vehicle-layout-draft-20261221`; SHA nền của lượt: `cb7845949e7de73f7d11de433ee5f3aa4c9a20d5`.
- Commit mã: `6499a63a7fed8820667aed1d75166686d3056db6`.
- Tệp: `frontend/src/app/globals.css`.
- Thay đổi: giới hạn kích thước hộp thoại theo viewport động `100dvh` và safe-area; cuộn dọc độc lập, `overscroll-behavior: contain`, `-webkit-overflow-scrolling: touch`; chống tràn ngang; nút và trường nhập đạt vùng chạm tối thiểu 44px; xếp hành động thành một cột trên màn hình hẹp; giảm hiệu ứng backdrop khi người dùng yêu cầu giảm chuyển động.
- Lý do: tránh hộp thoại bị khuất bởi thanh địa chỉ/home indicator iOS, cuộn nền ngoài ý muốn và nút thao tác quá nhỏ.
- Kiểm thử: chưa chạy cục bộ trong phiên này; cần CI build, Chromium/WebKit và E2E viewport iPhone trên đúng SHA mới. Không tuyên bố đã nghiệm thu.
- Việc chưa làm: kiểm thử Safari/iPhone thiết bị thật; kiểm tra tương tác focus/đóng dialog trong các luồng thực tế; tiếp tục P3 quản trị/API và P0 độc lập.
- Khôi phục: revert commit `6499a63a7fed8820667aed1d75166686d3056db6` nếu phát hiện hồi quy bố cục hoặc cuộn.
- PR đang tiếp tục: #76; chưa merge, chưa deploy.
