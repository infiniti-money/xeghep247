-- Chạy sau nghiệm thu staging; yêu cầu pg_cron đã bật.
-- Mỗi lệnh là một giao dịch riêng; tối đa 1 cặp/phút, không gom khóa nhiều cặp.
begin;
select cron.schedule('xeghep-roundtrip-expiry','* * * * *',
  $job$select public.expire_next_roundtrip_pair();$job$);
commit;
-- Đo tồn đọng trên staging trước khi bật; không dùng lịch này nếu tốc độ dọn không đủ.
-- Rollback:
-- select cron.unschedule('xeghep-roundtrip-expiry');
