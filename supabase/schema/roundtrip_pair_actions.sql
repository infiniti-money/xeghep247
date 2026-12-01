-- Giữ/hủy hai đơn đã được máy chủ tạo và định giá. Không tự tạo đơn hoặc thanh toán.
begin;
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
language plpgsql security invoker set search_path=pg_catalog,public as $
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
end $;
create constraint trigger roundtrip_booking_state after update on public.passenger_bookings deferrable initially deferred for each row execute function public.check_roundtrip_state();
create constraint trigger roundtrip_seat_state after insert or update or delete on public.seat_reservations deferrable initially deferred for each row execute function public.check_roundtrip_state();
create constraint trigger roundtrip_member_state after insert on public.roundtrip_pair_members deferrable initially deferred for each row execute function public.check_roundtrip_state();
revoke all on function public.check_roundtrip_state() from public,anon,authenticated;

commit;
