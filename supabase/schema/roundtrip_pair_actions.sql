-- Giữ/hủy hai đơn đã được máy chủ tạo và định giá. Không tự tạo đơn hoặc thanh toán.
begin;
-- Dọn cặp hết hạn nguyên tử; sức chứa tính từ ghế còn hoạt động, không cộng bộ đếm.
create function public.expire_roundtrip_pair(p_pair uuid)
returns integer language plpgsql security invoker set search_path=pg_catalog,public as $$
declare n integer; cutoff timestamptz;
begin
 perform 1 from public.trips t where t.id in(select q.trip_id from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=p_pair) order by t.id for update;
 perform 1 from public.passenger_bookings q where q.id in(select booking_id from public.roundtrip_pair_members where pair_id=p_pair) order by q.id for update;
 cutoff:=clock_timestamp();
 if not exists(select 1 from public.roundtrip_pair_members m join public.seat_reservations s on s.booking_id=m.booking_id where m.pair_id=p_pair and s.status='held' and s.expires_at<=cutoff) then return 0;end if;
 update public.seat_reservations s set status='expired' where s.status='held' and s.booking_id in(select booking_id from public.roundtrip_pair_members where pair_id=p_pair);
 get diagnostics n=row_count;
 -- Hết hạn làm mất hiệu lực mọi xác nhận của lượt giữ cũ.
 update public.passenger_bookings q set status='requested', passenger_confirmed_at=null, driver_confirmed_at=null where q.status='held' and q.id in(select booking_id from public.roundtrip_pair_members where pair_id=p_pair);
 return n;
end $$;
revoke all on function public.expire_roundtrip_pair(uuid) from public,anon,authenticated;
grant execute on function public.expire_roundtrip_pair(uuid) to service_role;
create or replace function public.hold_booking_seats(p_actor uuid,p_booking uuid,p_codes text[])
returns timestamptz language plpgsql security invoker set search_path=pg_catalog,public,extensions as $$
declare b public.passenger_bookings%rowtype; t public.trips%rowtype; v public.vehicles%rowtype; deadline timestamptz; n integer;
begin
 select * into b from public.passenger_bookings where id=p_booking and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found'; end if;
 select * into t from public.trips where id=b.trip_id for update;
 select * into b from public.passenger_bookings where id=p_booking and passenger_id=p_actor for update;
 if not found then raise exception 'booking_not_found'; end if;
 select * into v from public.vehicles where id=t.vehicle_id for share;
 if t.status<>'open' or t.departure_time<=clock_timestamp() or not v.passenger_eligible or t.service_type not in ('passenger','tourism') then raise exception 'trip_unavailable'; end if;
 if b.status not in ('requested','held') then raise exception 'booking_state'; end if;
 if p_codes is null or cardinality(p_codes)<>b.seats or b.seats>v.passenger_seats or b.seats>t.available_seats then raise exception 'invalid_seats'; end if;
 select count(distinct x) into n from unnest(p_codes) x;
 if n<>b.seats then raise exception 'invalid_seats'; end if;
 if (select count(*) from public.trip_seats s join public.seat_layouts l on l.vehicle_id=v.id and l.seat_code=s.seat_code where s.trip_id=t.id and s.seat_code=any(p_codes))<>b.seats then raise exception 'invalid_inventory'; end if;
 -- Capacity is checked per segment, not globally decremented: adjacent legs can reuse seats.
 update public.seat_reservations set status='expired' where trip_id=t.id and status='held' and expires_at<=clock_timestamp() and not exists(select 1 from public.roundtrip_pair_members m where m.booking_id=seat_reservations.booking_id);
 update public.passenger_bookings q set status='requested', passenger_confirmed_at=null, driver_confirmed_at=null where q.trip_id=t.id and q.status='held' and not exists(select 1 from public.roundtrip_pair_members m where m.booking_id=q.id) and not exists(select 1 from public.seat_reservations r where r.booking_id=q.id and r.status='held');
 if exists(select 1 from public.seat_reservations where booking_id=b.id and status='held') then
  if (select array_agg(seat_code order by seat_code) from public.seat_reservations where booking_id=b.id and status='held')=(select array_agg(x order by x) from unnest(p_codes) x) then
   return (select min(expires_at) from public.seat_reservations where booking_id=b.id and status='held');
  end if;
  raise exception 'active_hold_exists';
 end if;
 if exists(select 1 from public.trip_stops s where s.trip_id=t.id and s.stop_index>=b.from_stop and s.stop_index<b.to_stop and
 (select count(*) from public.seat_reservations r where r.trip_id=t.id and r.status in ('held','confirmed') and r.from_stop<=s.stop_index and r.to_stop>s.stop_index)+b.seats>least(v.passenger_seats,t.available_seats)) then raise exception 'capacity_exceeded'; end if;
 deadline:=clock_timestamp()+interval '10 minutes';
 insert into public.seat_reservations(booking_id,trip_id,seat_code,from_stop,to_stop,status,expires_at)
 select b.id,t.id,x,b.from_stop,b.to_stop,'held',deadline from unnest(p_codes) x;
 update public.passenger_bookings set status='held' where id=b.id;
 return deadline;
end $$;

create or replace function public.hold_roundtrip_seats(p_actor uuid,p_out uuid,p_back uuid,p_out_codes text[],p_back_codes text[],p_charter boolean default false)
returns timestamptz language plpgsql security invoker set search_path=pg_catalog,public as $$
declare a public.passenger_bookings%rowtype; b public.passenger_bookings%rowtype; ta public.trips%rowtype; tb public.trips%rowtype; va public.vehicles%rowtype; vb public.vehicles%rowtype; da timestamptz; db timestamptz; deadline timestamptz;
begin
 if p_actor is null or p_out is null or p_back is null or p_out=p_back or p_charter is null then raise exception 'invalid_pair';end if;
 select * into a from public.passenger_bookings where id=p_out and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select * into b from public.passenger_bookings where id=p_back and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 -- Khóa cả hai chuyến theo UUID, sau đó khóa đơn; cùng thứ tự với RPC giữ ghế hiện hữu.
 perform 1 from public.trips where id in(a.trip_id,b.trip_id) order by id for update;
 perform 1 from public.passenger_bookings where id in(p_out,p_back) order by id for update;
 if not exists(select 1 from public.roundtrip_pair_members m join public.roundtrip_pair_members n using(pair_id) where m.booking_id=p_out and m.leg='out' and n.booking_id=p_back and n.leg='back') then raise exception 'invalid_pair';end if;
 if not exists(select 1 from public.users where id=p_actor and role='passenger' and is_verified) then raise exception 'booking_not_found';end if;
 select * into a from public.passenger_bookings where id=p_out and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select * into b from public.passenger_bookings where id=p_back and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select * into ta from public.trips where id=a.trip_id;
 select * into tb from public.trips where id=b.trip_id;
 perform 1 from public.vehicles where id in(ta.vehicle_id,tb.vehicle_id) order by id for share;
 select * into va from public.vehicles where id=ta.vehicle_id;
 select * into vb from public.vehicles where id=tb.vehicle_id;
 if a.service_type<>'tourism' or b.service_type<>'tourism' or a.trip_id=b.trip_id or
 not exists(select 1 from public.tourism_itineraries i join public.trip_search_publications pa on pa.trip_id=i.trip_id join public.trip_search_publications pb on pb.trip_id=i.return_trip_id where i.trip_id=a.trip_id and i.return_trip_id=b.trip_id and pa.origin_place_id=pb.destination_place_id and pa.destination_place_id=pb.origin_place_id)
 or tb.departure_time<ta.estimated_arrival_time or
 not exists(select 1 from public.users where id=ta.driver_id and role='driver' and is_verified) or
 not exists(select 1 from public.users where id=tb.driver_id and role='driver' and is_verified)
 then raise exception 'invalid_pair';end if;
 if a.from_stop<>(select min(stop_index) from public.trip_stops where trip_id=a.trip_id) or a.to_stop<>(select max(stop_index) from public.trip_stops where trip_id=a.trip_id)
 or b.from_stop<>(select min(stop_index) from public.trip_stops where trip_id=b.trip_id) or b.to_stop<>(select max(stop_index) from public.trip_stops where trip_id=b.trip_id)
 then raise exception 'invalid_pair';end if;
 if p_charter then
  if a.seats<>va.passenger_seats or b.seats<>vb.passenger_seats or ta.available_seats<>va.passenger_seats or tb.available_seats<>vb.passenger_seats
  or (select count(*) from public.trip_seats where trip_id=a.trip_id)<>va.passenger_seats or (select count(*) from public.trip_seats where trip_id=b.trip_id)<>vb.passenger_seats
  then raise exception 'charter_capacity';end if;
 elsif a.seats<>b.seats then raise exception 'invalid_pair';end if;
 -- Lỗi ở chiều về hủy toàn bộ thay đổi chiều đi trong cùng giao dịch.
 perform public.expire_roundtrip_pair((select pair_id from public.roundtrip_pair_members where booking_id=p_out));
 da:=public.hold_booking_seats(p_actor,p_out,p_out_codes);
 db:=public.hold_booking_seats(p_actor,p_back,p_back_codes);
 deadline:=least(da,db);
 update public.seat_reservations set expires_at=deadline where booking_id in(p_out,p_back) and status='held';
 return deadline;
end $$;
create or replace function public.cancel_roundtrip_seats(p_actor uuid,p_out uuid,p_back uuid)
returns boolean language plpgsql security invoker set search_path=pg_catalog,public as $$
declare a public.passenger_bookings%rowtype; b public.passenger_bookings%rowtype;
begin
 if p_actor is null or p_out is null or p_back is null or p_out=p_back then raise exception 'invalid_pair';end if;
 select * into a from public.passenger_bookings where id=p_out and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select * into b from public.passenger_bookings where id=p_back and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 perform 1 from public.trips where id in(a.trip_id,b.trip_id) order by id for update;
 perform 1 from public.passenger_bookings where id in(p_out,p_back) order by id for update;
 if not exists(select 1 from public.roundtrip_pair_members m join public.roundtrip_pair_members n using(pair_id) where m.booking_id=p_out and m.leg='out' and n.booking_id=p_back and n.leg='back') then raise exception 'invalid_pair';end if;
 if not exists(select 1 from public.users where id=p_actor and role='passenger' and is_verified) then raise exception 'booking_not_found';end if;
 if a.service_type<>'tourism' or b.service_type<>'tourism' or not exists(select 1 from public.tourism_itineraries where trip_id=a.trip_id and return_trip_id=b.trip_id) then raise exception 'invalid_pair';end if;
 perform public.cancel_booking_seats(p_actor,p_out);
 perform public.cancel_booking_seats(p_actor,p_back);
 return true;
end $$;
revoke all on function public.hold_roundtrip_seats(uuid,uuid,uuid,text[],text[],boolean),public.cancel_roundtrip_seats(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hold_roundtrip_seats(uuid,uuid,uuid,text[],text[],boolean),public.cancel_roundtrip_seats(uuid,uuid,uuid) to service_role;
-- Điểm vào nghiệp vụ chỉ nhận ID cặp, không nhận hai ID đơn tùy ý.
create function public.hold_roundtrip_pair(p_actor uuid,p_pair uuid,p_out_codes text[],p_back_codes text[],p_charter boolean default false)
returns timestamptz language plpgsql security invoker set search_path=pg_catalog,public as $$
declare a uuid;b uuid;
begin
 select m.booking_id into a from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=p_pair and m.leg='out' and q.passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select m.booking_id into b from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=p_pair and m.leg='back' and q.passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 return public.hold_roundtrip_seats(p_actor,a,b,p_out_codes,p_back_codes,p_charter);
end $$;
create function public.cancel_roundtrip_pair(p_actor uuid,p_pair uuid)
returns boolean language plpgsql security invoker set search_path=pg_catalog,public as $$
declare a uuid;b uuid;
begin
 select m.booking_id into a from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=p_pair and m.leg='out' and q.passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select m.booking_id into b from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=p_pair and m.leg='back' and q.passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 return public.cancel_roundtrip_seats(p_actor,a,b);
end $$;
revoke all on function public.hold_roundtrip_pair(uuid,uuid,text[],text[],boolean),public.cancel_roundtrip_pair(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hold_roundtrip_pair(uuid,uuid,text[],text[],boolean),public.cancel_roundtrip_pair(uuid,uuid) to service_role;

-- Ràng buộc cuối giao dịch: không cho một chiều đổi trạng thái độc lập.
create function public.check_roundtrip_state() returns trigger
language plpgsql security invoker set search_path=pg_catalog,public as $$
declare bid uuid; pid uuid; n integer; states integer;
begin
 if TG_TABLE_NAME='roundtrip_pair_members' then bid:=new.booking_id;
 elsif TG_TABLE_NAME='passenger_bookings' then bid:=new.id;
 else bid:=case when TG_OP='DELETE' then old.booking_id else new.booking_id end;
 end if;
 select pair_id into pid from public.roundtrip_pair_members where booking_id=bid;
 if not found then return null; end if;
 select count(*),count(distinct q.status) into n,states
 from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=pid;
 if n<>2 or states<>1 then raise exception 'paired_booking_requires_roundtrip'; end if;
 if exists(select 1 from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id
 where m.pair_id=pid and (
 (q.status='held' and (select count(*) from public.seat_reservations s where s.booking_id=q.id and s.status='held')<>q.seats)
 or (q.status='confirmed' and (select count(*) from public.seat_reservations s where s.booking_id=q.id and s.status='confirmed')<>q.seats)
 or (q.status in ('requested','cancelled') and exists(select 1 from public.seat_reservations s where s.booking_id=q.id and s.status in ('held','confirmed')))
 )) then raise exception 'paired_booking_requires_roundtrip'; end if;
 return null;
end $$;
create constraint trigger roundtrip_booking_state after update on public.passenger_bookings deferrable initially deferred for each row execute function public.check_roundtrip_state();
create constraint trigger roundtrip_seat_state after insert or update or delete on public.seat_reservations deferrable initially deferred for each row execute function public.check_roundtrip_state();
create constraint trigger roundtrip_member_state after insert on public.roundtrip_pair_members deferrable initially deferred for each row execute function public.check_roundtrip_state();
revoke all on function public.check_roundtrip_state() from public,anon,authenticated;


-- Mỗi lần gọi chỉ xử lý một cặp để không giữ khóa nhiều cặp trái thứ tự.
create function public.expire_next_roundtrip_pair()
returns integer language plpgsql security invoker set search_path=pg_catalog,public as $$
declare pid uuid;
begin
 select m.pair_id into pid from public.roundtrip_pair_members m
 join public.seat_reservations s on s.booking_id=m.booking_id
 where s.status='held' and s.expires_at<=clock_timestamp()
 order by s.expires_at,m.pair_id limit 1;
 if not found then return 0;end if;
 return public.expire_roundtrip_pair(pid);
end $$;
revoke all on function public.expire_next_roundtrip_pair() from public,anon,authenticated;
grant execute on function public.expire_next_roundtrip_pair() to service_role;


-- Không cho xác nhận riêng một chiều, kể cả khi trạng thái vẫn held.
create or replace function public.confirm_booking_seats(p_actor uuid,p_booking uuid)
returns text language plpgsql security invoker set search_path=pg_catalog,public as $$
declare b public.passenger_bookings%rowtype; t public.trips%rowtype; v public.vehicles%rowtype; n integer;
begin
 select * into b from public.passenger_bookings where id=p_booking;
 if not found then raise exception 'booking_not_found'; end if;
 select * into t from public.trips where id=b.trip_id for update;
 select * into b from public.passenger_bookings where id=p_booking for update;
 if p_actor is null or (p_actor<>b.passenger_id and p_actor<>t.driver_id) then raise exception 'booking_not_found'; end if;
 if exists(select 1 from public.roundtrip_pair_members where booking_id=p_booking) then raise exception 'paired_booking_requires_roundtrip'; end if;
 if b.status='confirmed' then return 'confirmed'; end if;
 select * into v from public.vehicles where id=t.vehicle_id for share;
 if t.status<>'open' or t.departure_time<=clock_timestamp() or not v.passenger_eligible then raise exception 'trip_unavailable'; end if;
 if b.status<>'held' then raise exception 'booking_state'; end if;
 select count(*) into n from public.seat_reservations where booking_id=b.id and status='held' and expires_at>clock_timestamp();
 if n<>b.seats then raise exception 'hold_expired'; end if;
 update public.passenger_bookings set
 passenger_confirmed_at=case when p_actor=b.passenger_id then coalesce(passenger_confirmed_at,clock_timestamp()) else passenger_confirmed_at end,
 driver_confirmed_at=case when p_actor=t.driver_id and p_actor<>b.passenger_id then coalesce(driver_confirmed_at,clock_timestamp()) else driver_confirmed_at end
 where id=b.id returning * into b;
 if b.passenger_confirmed_at is not null and b.driver_confirmed_at is not null then
 update public.seat_reservations set status='confirmed' where booking_id=b.id and status='held';
 update public.passenger_bookings set status='confirmed' where id=b.id;
 return 'confirmed';
 end if;
 return 'held';
end $$;

commit;
