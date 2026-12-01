-- Bản nháp chạy CI nội bộ; không tự áp dụng lên Supabase hosted.
begin;
set local search_path=public,extensions,pg_catalog;
-- Danh mục địa danh công cộng do vận hành phê duyệt, không sao chép địa chỉ cá nhân.
create table public.search_places (
 id uuid primary key default gen_random_uuid(),
 label text not null check(length(trim(label)) between 1 and 120),
 location geometry(Point,4326) not null check(not ST_IsEmpty(location))
);
create unique index search_places_label on public.search_places(lower(trim(label)));
-- Mặc định chuyến không công khai; chỉ nhân viên vận hành được đưa vào danh mục.
create table public.trip_search_publications (
 trip_id uuid primary key references public.trips(id) on delete cascade,
 origin_place_id uuid not null references public.search_places(id),
 destination_place_id uuid not null references public.search_places(id),
 check(origin_place_id<>destination_place_id)
);
alter table public.search_places enable row level security;
alter table public.trip_search_publications enable row level security;
revoke all on public.search_places,public.trip_search_publications from public,anon,authenticated;
grant select,insert,update,delete on public.search_places,public.trip_search_publications to service_role;
create function public.search_trips_v1(p_service text,p_origin text,p_destination text,p_date date,p_quantity numeric,p_volume numeric)
returns jsonb language sql stable security invoker set search_path=pg_catalog,public,extensions as $$
 select jsonb_build_object('version',1,'trips',coalesce(jsonb_agg(jsonb_build_object(
  'id',x.id,'service',x.service_type,
  'departureTime',to_char(x.departure_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'arrivalTime',to_char(x.estimated_arrival_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
 ) order by x.departure_time,x.id),'[]'::jsonb))
 from (
 select t.id,t.service_type,t.departure_time,t.estimated_arrival_time
 from public.trip_search_publications pub
 join public.search_places a on a.id=pub.origin_place_id
 join public.search_places b on b.id=pub.destination_place_id
 join public.trips t on t.id=pub.trip_id
 join public.vehicles v on v.id=t.vehicle_id
 join public.users u on u.id=t.driver_id
 where p_service in ('cargo','passenger','tourism') and p_quantity>0
 and t.service_type=p_service and t.status='open' and t.departure_time>now()
 and u.is_verified and u.role='driver'
 and lower(trim(a.label))=lower(trim(p_origin)) and lower(trim(b.label))=lower(trim(p_destination))
 and t.departure_time>=p_date::timestamp at time zone 'Asia/Ho_Chi_Minh'
 and t.departure_time<(p_date+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'
 and ST_DWithin(t.route_polyline::geography,a.location::geography,10000)
 and ST_DWithin(t.route_polyline::geography,b.location::geography,10000)
 and ST_LineLocatePoint(t.route_polyline,a.location)<ST_LineLocatePoint(t.route_polyline,b.location)
 and ((p_service='cargo' and p_volume>0 and p_quantity<=least(t.available_weight_kg,v.max_weight_kg)
       and p_volume<=least(t.available_volume_m3,v.max_volume_m3))
 or (p_service in ('passenger','tourism') and p_volume is null and p_quantity=trunc(p_quantity)
       and v.passenger_eligible and p_quantity<=least(t.available_seats,v.passenger_seats)
       -- Bảo thủ: ghế đang giữ/đã xác nhận trên bất kỳ chặng nào không được tính.
       and p_quantity<=(select count(*) from public.trip_seats s where s.trip_id=t.id
          and not exists(select 1 from public.seat_reservations r where r.trip_id=s.trip_id and r.seat_code=s.seat_code and r.status in ('held','confirmed')))))
 order by t.departure_time,t.id limit 100
 ) x;
$$;
revoke all on function public.search_trips_v1(text,text,text,date,numeric,numeric) from public,anon,authenticated;
grant execute on function public.search_trips_v1(text,text,text,date,numeric,numeric) to service_role;
commit;
