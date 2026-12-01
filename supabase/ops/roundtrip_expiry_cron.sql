-- Chỉ chạy sau nghiệm thu staging, bằng tài khoản quản trị DB.
-- Yêu cầu pg_cron đã được bật; không tự bật extension hoặc triển khai production.
begin;
select cron.schedule('xeghep-roundtrip-expiry','* * * * *',
  $job$select public.expire_next_roundtrip_pair();$job$);
commit;
-- Rollback: select cron.unschedule('xeghep-roundtrip-expiry');
