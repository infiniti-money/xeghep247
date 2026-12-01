-- Cặp đơn bất biến, chỉ ghi bởi máy chủ. Không tự tạo đơn hoặc giá.
begin;
create table public.roundtrip_pair_members(
 pair_id uuid not null,
 booking_id uuid primary key references public.passenger_bookings(id),
 leg text not null check(leg in ('out','back')),
 unique(pair_id,leg)
);
alter table public.roundtrip_pair_members enable row level security;
revoke all on public.roundtrip_pair_members from public,anon,authenticated,service_role;
grant select,insert on public.roundtrip_pair_members to service_role;
create function public.register_roundtrip_pair(p_actor uuid,p_out uuid,p_back uuid)
returns uuid language plpgsql security invoker set search_path=pg_catalog,public as $$
declare a public.passenger_bookings%rowtype;b public.passenger_bookings%rowtype;pair uuid;
begin
 if p_actor is null or p_out is null or p_back is null or p_out=p_back then raise exception 'invalid_pair';end if;
 select * into a from public.passenger_bookings where id=p_out and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select * into b from public.passenger_bookings where id=p_back and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 perform 1 from public.trips where id in(a.trip_id,b.trip_id) order by id for update;
 perform 1 from public.passenger_bookings where id in(p_out,p_back) order by id for update;
 select * into a from public.passenger_bookings where id=p_out and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select * into b from public.passenger_bookings where id=p_back and passenger_id=p_actor;
 if not found then raise exception 'booking_not_found';end if;
 select m.pair_id into pair from public.roundtrip_pair_members m join public.roundtrip_pair_members n using(pair_id) where m.booking_id=p_out and m.leg='out' and n.booking_id=p_back and n.leg='back';
 if found then return pair;end if;
 if a.service_type<>'tourism' or b.service_type<>'tourism' or a.status<>'requested' or b.status<>'requested' or a.trip_id=b.trip_id or not exists(select 1 from public.users where id=p_actor and role='passenger' and is_verified) or not exists(select 1 from public.tourism_itineraries where trip_id=a.trip_id and return_trip_id=b.trip_id) or exists(select 1 from public.seat_reservations where booking_id in(p_out,p_back) and status in ('held','confirmed')) then raise exception 'invalid_pair';end if;
 if exists(select 1 from public.roundtrip_pair_members where booking_id in(p_out,p_back)) then raise exception 'pair_already_bound';end if;
 pair:=gen_random_uuid();
 insert into public.roundtrip_pair_members values(pair,p_out,'out'),(pair,p_back,'back');
 return pair;
end $$;
-- Chỉ xác nhận sau khi hành khách và tài xế của cả hai chiều đồng ý.
create function public.confirm_roundtrip_pair(p_actor uuid,p_pair uuid)
returns text language plpgsql security invoker set search_path=pg_catalog,public as $$
declare a public.passenger_bookings%rowtype;b public.passenger_bookings%rowtype;ta public.trips%rowtype;tb public.trips%rowtype;actor_role text;
begin
 select q.* into a from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=p_pair and m.leg='out';
 if not found then raise exception 'booking_not_found';end if;
 select q.* into b from public.roundtrip_pair_members m join public.passenger_bookings q on q.id=m.booking_id where m.pair_id=p_pair and m.leg='back';
 if not found then raise exception 'booking_not_found';end if;
 perform 1 from public.trips where id in(a.trip_id,b.trip_id) order by id for update;
 perform 1 from public.passenger_bookings where id in(a.id,b.id) order by id for update;
 select * into a from public.passenger_bookings where id=a.id;
 select * into b from public.passenger_bookings where id=b.id;
 select * into ta from public.trips where id=a.trip_id;
 select * into tb from public.trips where id=b.trip_id;
 select role into actor_role from public.users where id=p_actor and is_verified;
 if not found or a.passenger_id<>b.passenger_id or not ((actor_role='passenger' and p_actor=a.passenger_id) or (actor_role='driver' and p_actor in (ta.driver_id,tb.driver_id))) then raise exception 'booking_not_found';end if;
 if a.status='confirmed' and b.status='confirmed' then return 'confirmed';end if;
 if a.status<>'held' or b.status<>'held' then raise exception 'booking_state';end if;
 perform 1 from public.vehicles where id in(ta.vehicle_id,tb.vehicle_id) order by id for share;
 if ta.status<>'open' or tb.status<>'open' or ta.departure_time<=clock_timestamp() or tb.departure_time<=clock_timestamp() or not exists(select 1 from public.vehicles where id=ta.vehicle_id and passenger_eligible) or not exists(select 1 from public.vehicles where id=tb.vehicle_id and passenger_eligible) or not exists(select 1 from public.users where id=ta.driver_id and role='driver' and is_verified) or not exists(select 1 from public.users where id=tb.driver_id and role='driver' and is_verified) then raise exception 'trip_unavailable';end if;
 if (select count(*) from public.seat_reservations where booking_id=a.id and status='held' and expires_at>clock_timestamp())<>a.seats or (select count(*) from public.seat_reservations where booking_id=b.id and status='held' and expires_at>clock_timestamp())<>b.seats then raise exception 'hold_expired';end if;
 update public.passenger_bookings set passenger_confirmed_at=case when actor_role='passenger' then coalesce(passenger_confirmed_at,clock_timestamp()) else passenger_confirmed_at end,
 driver_confirmed_at=case when actor_role='driver' and ((id=a.id and p_actor=ta.driver_id) or (id=b.id and p_actor=tb.driver_id)) then coalesce(driver_confirmed_at,clock_timestamp()) else driver_confirmed_at end where id in(a.id,b.id);
 if (select count(*) from public.passenger_bookings where id in(a.id,b.id) and passenger_confirmed_at is not null and driver_confirmed_at is not null)=2 then
  update public.seat_reservations set status='confirmed' where booking_id in(a.id,b.id) and status='held';
  update public.passenger_bookings set status='confirmed' where id in(a.id,b.id);
  return 'confirmed';
 end if;
 return 'held';
end $$;
revoke all on function public.register_roundtrip_pair(uuid,uuid,uuid),public.confirm_roundtrip_pair(uuid,uuid) from public,anon,authenticated;
grant execute on function public.register_roundtrip_pair(uuid,uuid,uuid),public.confirm_roundtrip_pair(uuid,uuid) to service_role;
commit;
