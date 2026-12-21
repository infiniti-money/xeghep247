-- Tìm cặp chuyến du lịch khứ hồi đã được công bố; chỉ trả DTO công khai.
begin;
set local search_path=public,extensions,pg_catalog;
create function public.search_tourism_roundtrip_v1(p_origin text,p_destination text,p_date date,p_return_date date,p_quantity integer,p_charter boolean default false)
returns jsonb language sql stable security invoker set search_path=pg_catalog,public,extensions as $$
 select jsonb_build_object('version',1,'trips',coalesce(jsonb_agg(jsonb_build_object(
  'id',a.id,'service','tourism',
  'departureTime',to_char(a.departure_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'arrivalTime',to_char(a.estimated_arrival_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'vehicleType',va.vehicle_type,
  'stops',(select coalesce(jsonb_agg(jsonb_build_object('index',ps.stop_index,'name',sp.label) order by ps.stop_index),'[]'::jsonb)
   from public.trip_public_stops ps join public.search_places sp on sp.id=ps.place_id where ps.trip_id=a.id),
  'returnTrip',jsonb_build_object(
   'id',b.id,'service','tourism',
   'departureTime',to_char(b.departure_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
   'arrivalTime',to_char(b.estimated_arrival_time at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
   'vehicleType',vb.vehicle_type,
   'stops',(select coalesce(jsonb_agg(jsonb_build_object('index',ps.stop_index,'name',sp.label) order by ps.stop_index),'[]'::jsonb)
    from public.trip_public_stops ps join public.search_places sp on sp.id=ps.place_id where ps.trip_id=b.id)
  )
 ) order by a.departure_time,a.id),'[]'::jsonb))
 from public.tourism_itineraries i
 join public.trips a on a.id=i.trip_id join public.trips b on b.id=i.return_trip_id
 join public.trip_search_publications pa on pa.trip_id=a.id join public.trip_search_publications pb on pb.trip_id=b.id
 join public.search_places oa on oa.id=pa.origin_place_id join public.search_places da on da.id=pa.destination_place_id
 join public.search_places ob on ob.id=pb.origin_place_id join public.search_places db on db.id=pb.destination_place_id
 join public.vehicles va on va.id=a.vehicle_id join public.vehicles vb on vb.id=b.vehicle_id
 join public.users ua on ua.id=a.driver_id join public.users ub on ub.id=b.driver_id
 cross join lateral (select min(stop_index) lo,max(stop_index) hi from public.trip_stops where trip_id=a.id) sa
 cross join lateral (select min(stop_index) lo,max(stop_index) hi from public.trip_stops where trip_id=b.id) sb
 where p_origin is not null and p_destination is not null and p_date is not null and p_return_date>=p_date
 and p_quantity between 1 and 16 and p_charter is not null
 and a.id in (select candidate.id from public.trips candidate where candidate.service_type='tourism' and candidate.status='open'
  and (candidate.departure_time at time zone 'Asia/Ho_Chi_Minh')::date=p_date order by candidate.departure_time,candidate.id limit 100)
 and a.service_type='tourism' and b.service_type='tourism' and a.status='open' and b.status='open'
 and a.departure_time>now() and b.departure_time>=a.estimated_arrival_time
 and (a.departure_time at time zone 'Asia/Ho_Chi_Minh')::date=p_date
 and (b.departure_time at time zone 'Asia/Ho_Chi_Minh')::date=p_return_date
 and lower(trim(oa.label))=lower(trim(p_origin)) and lower(trim(da.label))=lower(trim(p_destination))
 and pb.origin_place_id=pa.destination_place_id and pb.destination_place_id=pa.origin_place_id
 and ST_DWithin(a.route_polyline::geography,oa.location::geography,10000) and ST_DWithin(a.route_polyline::geography,da.location::geography,10000)
 and ST_LineLocatePoint(a.route_polyline,oa.location)<ST_LineLocatePoint(a.route_polyline,da.location)
 and ST_DWithin(b.route_polyline::geography,ob.location::geography,10000) and ST_DWithin(b.route_polyline::geography,db.location::geography,10000)
 and ST_LineLocatePoint(b.route_polyline,ob.location)<ST_LineLocatePoint(b.route_polyline,db.location)
 and ua.role='driver' and ua.is_verified and ub.role='driver' and ub.is_verified
 and va.passenger_eligible and vb.passenger_eligible
 and p_quantity<=least(a.available_seats,b.available_seats,va.passenger_seats,vb.passenger_seats)
 and exists(select 1 from public.trip_public_stops s where s.trip_id=a.id and s.stop_index=sa.lo and s.place_id=pa.origin_place_id)
 and exists(select 1 from public.trip_public_stops s where s.trip_id=a.id and s.stop_index=sa.hi and s.place_id=pa.destination_place_id)
 and exists(select 1 from public.trip_public_stops s where s.trip_id=b.id and s.stop_index=sb.lo and s.place_id=pb.origin_place_id)
 and exists(select 1 from public.trip_public_stops s where s.trip_id=b.id and s.stop_index=sb.hi and s.place_id=pb.destination_place_id)
 and p_quantity<=(select count(*) from public.available_trip_seats_v1(a.id,sa.lo,sa.hi) where available)
 and p_quantity<=(select count(*) from public.available_trip_seats_v1(b.id,sb.lo,sb.hi) where available)
 and (not p_charter or (p_quantity=va.passenger_seats and p_quantity=vb.passenger_seats
  and p_quantity=(select count(*) from public.available_trip_seats_v1(a.id,sa.lo,sa.hi) where available)
  and p_quantity=(select count(*) from public.available_trip_seats_v1(b.id,sb.lo,sb.hi) where available)))
;
$$;
revoke all on function public.search_tourism_roundtrip_v1(text,text,date,date,integer,boolean) from public,anon,authenticated;
grant execute on function public.search_tourism_roundtrip_v1(text,text,date,date,integer,boolean) to service_role;
commit;
