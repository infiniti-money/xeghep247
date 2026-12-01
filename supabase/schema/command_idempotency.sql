-- Bản nháp Postgres: lưu biên nhận cùng giao dịch nghiệp vụ. Không dùng cho lệnh tạo mới chưa hoàn thiện.
begin;
create table public.command_receipts(
 actor_id uuid not null references public.users(id),
 request_key text not null check(request_key ~ '^[A-Za-z0-9_-]{16,128}$'),
 command jsonb not null check(octet_length(command::text)<=16384),
 result_id uuid,
 created_at timestamptz not null default now(),
 primary key(actor_id,request_key)
);
alter table public.command_receipts enable row level security;
revoke all on public.command_receipts from public,anon,authenticated;
grant select,insert,update on public.command_receipts to service_role;
create function public.execute_existing_command_v1(p_actor uuid,p_key text,p_command jsonb)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare r public.command_receipts%rowtype; k text; target uuid; actor_role text; codes text[];
begin
 if p_actor is null or p_key is null or p_key !~ '^[A-Za-z0-9_-]{16,128}$' or p_command is null or jsonb_typeof(p_command)<>'object' or octet_length(p_command::text)>16384 then raise exception 'invalid_command';end if;
 select role into actor_role from public.users where id=p_actor and is_verified;
 if not found then raise exception 'forbidden';end if;
 k:=p_command->>'kind';
 if k in ('cargo:confirm','cargo:cancel') then
  if p_command-'kind'-'matchId'<>'{}'::jsonb or jsonb_typeof(p_command->'matchId') is distinct from 'string' then raise exception 'invalid_command';end if;
  if (k='cargo:cancel' and actor_role<>'shipper') or (k='cargo:confirm' and actor_role not in ('driver','shipper')) then raise exception 'forbidden';end if;
  target:=(p_command->>'matchId')::uuid;
 elsif k in ('seat:hold','seat:confirm','seat:cancel') then
  if jsonb_typeof(p_command->'bookingId') is distinct from 'string' then raise exception 'invalid_command';end if;
  if (k in ('seat:hold','seat:cancel') and actor_role<>'passenger') or (k='seat:confirm' and actor_role not in ('passenger','driver')) then raise exception 'forbidden';end if;
  target:=(p_command->>'bookingId')::uuid;
  if k='seat:hold' then
   if p_command-'kind'-'bookingId'-'seatCodes'<>'{}'::jsonb or jsonb_typeof(p_command->'seatCodes') is distinct from 'array' then raise exception 'invalid_command';end if;
   if jsonb_array_length(p_command->'seatCodes') not between 1 and 100 or exists(select 1 from jsonb_array_elements(p_command->'seatCodes') v where jsonb_typeof(v)<>'string' or (v#>>'{}') !~ '^[A-Za-z0-9_-]{1,12}$') then raise exception 'invalid_command';end if;
   select array_agg(v) into codes from jsonb_array_elements_text(p_command->'seatCodes') v;
  elsif p_command-'kind'-'bookingId'<>'{}'::jsonb then raise exception 'invalid_command';end if;
 else raise exception 'unsupported_command';end if;
 -- Khóa chuyến rồi đơn để đồng bộ với đăng ký cặp; không cho API đơn lẻ thay đổi cặp.
 if k in ('seat:hold','seat:confirm','seat:cancel') then
  perform 1 from public.trips where id=(select trip_id from public.passenger_bookings where id=target) for update;
  perform 1 from public.passenger_bookings where id=target for update;
  if exists(select 1 from public.roundtrip_pair_members where booking_id=target) then raise exception 'paired_booking_requires_roundtrip';end if;
 end if;
 -- Cùng actor/key được khóa bởi unique index; lỗi RPC rollback cả biên nhận.
 insert into public.command_receipts(actor_id,request_key,command) values(p_actor,p_key,p_command) on conflict do nothing;
 select * into r from public.command_receipts where actor_id=p_actor and request_key=p_key for update;
 if r.command is distinct from p_command then return jsonb_build_object('status','conflict');end if;
 if r.result_id is not null then return jsonb_build_object('status','accepted','id',r.result_id);end if;
 case k
 when 'cargo:confirm' then perform public.confirm_cargo_match(p_actor,target);
 when 'cargo:cancel' then perform public.cancel_cargo_match(p_actor,target);
 when 'seat:hold' then perform public.hold_booking_seats(p_actor,target,codes);
 when 'seat:confirm' then perform public.confirm_booking_seats(p_actor,target);
 when 'seat:cancel' then perform public.cancel_booking_seats(p_actor,target);
 else raise exception 'unsupported_command';
 end case;
 update public.command_receipts set result_id=target where actor_id=p_actor and request_key=p_key;
 return jsonb_build_object('status','accepted','id',target);
end $$;
revoke all on function public.execute_existing_command_v1(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.execute_existing_command_v1(uuid,text,jsonb) to service_role;
commit;
