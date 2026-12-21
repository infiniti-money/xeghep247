# P1 database foundation
core.sql is a draft for a clean database, not a generated Supabase migration. CI uses a disposable PostgreSQL 16/PostGIS container and test-only auth stubs; never deploy bootstrap.sql. Validate on a real local Supabase instance, inspect extension schema (public or extensions), run database advisors, generate a migration using Supabase CLI and re-test before hosting. No hosted project has been modified.
All exposed tables have RLS, owner-only reads and no client writes. The backend must validate identity, driver eligibility, capacity against vehicle limits, stop order and booking counts in transactions (P2/P3). Actual public search needs a privacy-safe API. Storage buckets/policies, auth provisioning, expiry cleanup and transactional booking API are not implemented yet. Expired holds remain blocking until status changes, by design.



## API đọc P4 — tích hợp có kiểm soát
- Worker đọc chi tiết chuyến qua RPC trip_detail_v1; chỉ trả điểm dừng đã công bố trong search_places, không trả trip_stops.address riêng. RPC bị thu hồi quyền public/anon/authenticated và chỉ cấp service_role.
- Worker đọc sơ đồ ghế qua available_trip_seats_v1; adapter chuyển hàng PostgREST sang DTO version 1, giữ danh sách rỗng là rỗng và fail-closed khi sai kiểu/chặng.
- Dashboard summary dùng dashboard_summary_v1; actor/role lấy từ Auth + public.users đã xác minh, không nhận role từ query/client.
- Supabase secret key chỉ ở Worker dưới SUPABASE_SECRET_KEY. Trình duyệt chỉ dùng NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY hoặc anon key để đăng nhập; access token chỉ giữ trong bộ nhớ, không localStorage/cookie.
- Đăng ký tài khoản đang khóa cho đến khi có trigger/provisioning hồ sơ và quy trình phân vai an toàn. Role nhà xe riêng chưa có trong schema hiện tại.
- Các SQL vẫn là schema draft chạy CI PostgreSQL/PostGIS; chưa tạo migration hosted và chưa áp dụng vào Supabase thật. Cần xác minh project, quyền, migration plan và backup trước khi áp dụng.
- Chưa hoàn thiện API tìm khứ hồi (lookupTrips fail-closed khi returnDate có giá trị), danh sách phương tiện, hồ sơ giấy tờ và signed URL private. Không mở giao dịch.
