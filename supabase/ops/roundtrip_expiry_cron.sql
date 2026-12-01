-- Chạy sau nghiệm thu staging; yêu cầu pg_cron đã bật.
-- Mỗi lệnh là một giao dịch riêng; tối đa 60 cặp/phút, không gom khóa nhiều cặp.
begin;
select cron.schedule('xeghep-roundtrip-expiry','1 second',
  $job$select public.expire_next_roundtrip_pair();$job$);
commit;
-- Yêu cầu pg_cron hỗ trợ lịch theo giây. Rollback:
-- select cron.unschedule('xeghep-roundtrip-expiry');
