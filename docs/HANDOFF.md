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


## Phiên P4 — Chuẩn hóa địa danh tìm chuyến (21/12/2026, UTC+7)
- Repository: `infiniti-money/xeghep247`; nhánh `fix/p4-chuan-hoa-dia-danh-tim-chuyen`; nền `a3773c960176ac5e8962055ffd73718a22d35f3c`.
- Thay đổi: tách `normalizePlaceName` thành module dùng chung; chuẩn hóa NFKC/NFD, dấu tiếng Việt, chữ hoa/thường và khoảng trắng Unicode trước khi chặn điểm đi/đến trùng nhau. Chuỗi nhập gốc không bị sửa.
- Kiểm thử mới: `frontend/tests/route-normalize.test.mjs` bao phủ hoa/thường, dấu, NBSP, nhiều khoảng trắng, dạng Unicode tổ hợp và giá trị không phải chuỗi.
- Tệp: `frontend/src/app/page.tsx`, `frontend/src/app/route-normalize.mjs`, `frontend/src/app/route-normalize.d.mts`, `frontend/tests/route-normalize.test.mjs`, `docs/ROADMAP.md`, `docs/HANDOFF.md`.
- Commit nhánh gần nhất trước khi cập nhật tài liệu: `cafd2b3ff1ec41c96db50fb38cf614533b590275`; CI chưa chạy/được xác minh trên head cuối cùng.
- Không thay API, auth, dữ liệu, giao dịch, secrets hoặc cấu hình triển khai. Không merge trước khi CI đúng head SHA đạt và review bắt buộc được đáp ứng.
- Khôi phục: revert PR/merge commit riêng nếu có hồi quy; không force-push.

- Cập nhật cuối phiên: sửa biểu thức Unicode property/whitespace và dữ liệu escape trong test; chạy Node độc lập xác nhận 5 assertion cốt lõi đạt. Head trước PR: `b5fa52fad2131aec68cc7e3737ef5b88408f99df`; CI GitHub vẫn phải xác minh trên SHA cuối cùng sau commit tài liệu này.
