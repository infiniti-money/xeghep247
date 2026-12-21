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


## Bàn giao P5 — WebKit E2E — 21/12/2026 (UTC+7)
- Nhánh: `test/p5-webkit-e2e-main-20261221`, nền `ad4e4374fd3873c312a7307eb5b901d0aed9ee44`.
- Giữ Chromium desktop/mobile; bổ sung WebKit desktop và iPhone 13 mô phỏng trong Playwright; workflow browser cài Chromium + WebKit.
- Mục tiêu kiểm tra cùng bộ E2E hiện hữu trên hai engine. Chưa tuyên bố tương thích Safari/iOS thật; cần kiểm tra thiết bị thật trước phát hành.
- Chờ CI đúng head SHA; nếu WebKit phát hiện khác biệt, sửa test/ứng dụng theo bằng chứng thay vì bỏ qua project.
