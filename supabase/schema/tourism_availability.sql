-- Bản nháp kiểm thử nội bộ; không đặt chỗ hoặc thu tiền.
begin;
set local search_path=public,extensions,pg_catalog;
-- Danh mục điểm dừng công khai, không trả địa chỉ riêng từ trip_stops.
create table public.trip_public_stops(
 trip_id uuid not null, stop_index integer not null, place_id uuid not null references public.search_places(id),
 primary key(trip_id,stop_index), foreign key(trip_id,stop_index) references public.trip_stops(trip_id,stop_index) on delete cascade
);
alter table public.trip_public_stops enable row level security;
revoke all on public.trip_public_stops from public,anon,authenticated;
grant select,insert,update,delete on public.trip_public_stops to service_role;
create function public.trip_detail_v1(p_trip uuid)
returns jsonb language sql stable security invoker set search_path=pg_catalog,public as $$
 select jsonb_build_object(
  'version',1,'id',t.id,'service',t.service_type,
  'stops',jsonb_agg(jsonb_build_object(
   'index',s.stop_index,'place',p.label,
   'eta',to_char(s.eta at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
  ) order by s.stop_index)
 )
 from public.trips t
 join public.trip_search_publications pub on pub.trip_id=t.id
 join public.users u on u.id=t.driver_id
 join public.vehicles v on v.id=t.vehicle_id
 join public.trip_public_stops ps on ps.trip_id=t.id
 join public.trip_stops s on s.trip_id=ps.trip_id and s.stop_index=ps.stop_index
 join public.search_places p on p.id=ps.place_id
 where t.id=p_trip and t.status='open' and t.departure_time>now()
 and u.is_verified and u.role='driver'
 and (t.service_type='cargo' or v.passenger_eligible)
 and exists(select 1 from public.trip_public_stops first_stop where first_stop.trip_id=t.id
  and first_stop.stop_index=(select min(x.stop_index) from public.trip_public_stops x where x.trip_id=t.id)
  and first_stop.place_id=pub.origin_place_id)
 and exists(select 1 from public.trip_public_stops last_stop where last_stop.trip_id=t.id
  and last_stop.stop_index=(select max(x.stop_index) from public.trip_public_stops x where x.trip_id=t.id)
  and last_stop.place_id=pub.destination_place_id)
 group by t.id,t.service_type
 having count(*) between 2 and 100;
$$;
revoke all on function public.trip_detail_v1(uuid) from public,anon,authenticated;
grant execute on function public.trip_detail_v1(uuid) to service_role;
-- Ghế chỉ có thể chọn từ sơ đồ xe và inventory của chuyến đã công bố.
create function public.available_trip_seats_v1(p_trip uuid,p_from integer,p_to integer)
returns table(seat_code text,row_number integer,column_number integer,available boolean)
language sql stable security invoker set search_path=pg_catalog,public as $$
 select s.seat_code,l.row_number,l.column_number,
 not exists(select 1 from public.seat_reservations r where r.trip_id=t.id and r.seat_code=s.seat_code
 and r.from_stop<p_to and r.to_stop>p_from and (r.status='confirmed' or (r.status='held' and r.expires_at>now())))
 from public.trips t join public.trip_search_publications pub on pub.trip_id=t.id
 join public.users u on u.id=t.driver_id join public.vehicles v on v.id=t.vehicle_id
 join public.trip_seats s on s.trip_id=t.id join public.seat_layouts l on l.vehicle_id=v.id and l.seat_code=s.seat_code
 where t.id=p_trip and t.service_type in ('passenger','tourism') and t.status='open' and t.departure_time>now()
 and u.is_verified and u.role='driver' and v.passenger_eligible and p_from>=0 and p_to>p_from
 and exists(select 1 from public.trip_public_stops a where a.trip_id=t.id and a.stop_index=p_from)
 and exists(select 1 from public.trip_public_stops b where b.trip_id=t.id and b.stop_index=p_to)
 order by l.row_number,l.column_number;
$$;
-- Xác minh cả hai chiều theo liên kết lịch trình và điểm công khai đảo chiều.
-- Chỉ là khả năng phục vụ tại thời điểm đọc, không phải giữ chỗ.
create function public.tourism_roundtrip_available_v1(p_trip uuid,p_return_date date,p_quantity integer,p_charter boolean default false)
returns boolean language sql stable security invoker set search_path=pg_catalog,public as $$
 select exists(
 select 1 from public.tourism_itineraries i
 join public.trips a on a.id=i.trip_id join public.trips b on b.id=i.return_trip_id
 join public.trip_search_publications pa on pa.trip_id=a.id join public.trip_search_publications pb on pb.trip_id=b.id
 join public.vehicles va on va.id=a.vehicle_id join public.vehicles vb on vb.id=b.vehicle_id
 join public.users ua on ua.id=a.driver_id join public.users ub on ub.id=b.driver_id
 cross join lateral (select min(stop_index) lo,max(stop_index) hi from public.trip_stops where trip_id=a.id) sa
 cross join lateral (select min(stop_index) lo,max(stop_index) hi from public.trip_stops where trip_id=b.id) sb
 where a.id=p_trip and a.status='open' and b.status='open' and a.departure_time>now() and b.departure_time>=a.estimated_arrival_time
 and p_return_date=(b.departure_time at time zone 'Asia/Ho_Chi_Minh')::date
 and pa.origin_place_id=pb.destination_place_id and pa.destination_place_id=pb.origin_place_id
 and ua.is_verified and ub.is_verified and ua.role='driver' and ub.role='driver'
 and va.passenger_eligible and vb.passenger_eligible and p_quantity between 1 and 100
 and p_quantity<=least(a.available_seats,b.available_seats,va.passenger_seats,vb.passenger_seats)
 and exists(select 1 from public.trip_public_stops x where x.trip_id=a.id and x.stop_index=sa.lo and x.place_id=pa.origin_place_id)
 and exists(select 1 from public.trip_public_stops x where x.trip_id=a.id and x.stop_index=sa.hi and x.place_id=pa.destination_place_id)
 and exists(select 1 from public.trip_public_stops x where x.trip_id=b.id and x.stop_index=sb.lo and x.place_id=pb.origin_place_id)
 and exists(select 1 from public.trip_public_stops x where x.trip_id=b.id and x.stop_index=sb.hi and x.place_id=pb.destination_place_id)
 and p_quantity<=(select count(*) from public.available_trip_seats_v1(a.id,sa.lo,sa.hi) where available)
 and p_quantity<=(select count(*) from public.available_trip_seats_v1(b.id,sb.lo,sb.hi) where available)
 and (not p_charter or (
 a.available_seats=va.passenger_seats and b.available_seats=vb.passenger_seats
 and va.passenger_seats=(select count(*) from public.available_trip_seats_v1(a.id,sa.lo,sa.hi) where available)
 and vb.passenger_seats=(select count(*) from public.available_trip_seats_v1(b.id,sb.lo,sb.hi) where available)
 ))
 );
$$;
revoke all on function public.available_trip_seats_v1(uuid,integer,integer),public.tourism_roundtrip_available_v1(uuid,date,integer,boolean) from public,anon,authenticated;
grant execute on function public.available_trip_seats_v1(uuid,integer,integer),public.tourism_roundtrip_available_v1(uuid,date,integer,boolean) to service_role;
commit;
