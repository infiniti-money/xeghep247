begin;
set local search_path=public,extensions,pg_catalog;
insert into auth.users values ('00000000-0000-0000-0000-000000000201'),('00000000-0000-0000-0000-000000000202');
insert into users(id,full_name,role,is_verified) values ('00000000-0000-0000-0000-000000000201','Tài xế đi','driver',true),('00000000-0000-0000-0000-000000000202','Tài xế về','driver',true);
insert into vehicles(id,driver_id,license_plate,vehicle_type,passenger_seats,passenger_eligible) values
('10000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000201','TEST-201','limousine',2,true),
('10000000-0000-0000-0000-000000000202','00000000-0000-0000-0000-000000000202','TEST-202','limousine',2,true);
insert into trips(id,driver_id,vehicle_id,service_type,origin_address,origin_lat,origin_lng,dest_address,dest_lat,dest_lng,route_polyline,departure_time,estimated_arrival_time,available_seats)
values
('20000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000201','10000000-0000-0000-0000-000000000201','tourism','private',21,105,'private',21,106,ST_GeomFromText('LINESTRING(105 21,106 21)',4326),((current_date+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'),((current_date+1)::timestamp at time zone 'Asia/Ho_Chi_Minh')+interval '2 hours',2),
('20000000-0000-0000-0000-000000000202','00000000-0000-0000-0000-000000000202','10000000-0000-0000-0000-000000000202','tourism','private',21,106,'private',21,105,ST_GeomFromText('LINESTRING(106 21,105 21)',4326),((current_date+2)::timestamp at time zone 'Asia/Ho_Chi_Minh'),((current_date+2)::timestamp at time zone 'Asia/Ho_Chi_Minh')+interval '2 hours',2);
insert into search_places(id,label,location) values
('30000000-0000-0000-0000-000000000201','A',ST_SetSRID(ST_MakePoint(105,21),4326)),
('30000000-0000-0000-0000-000000000202','B',ST_SetSRID(ST_MakePoint(106,21),4326)),
('30000000-0000-0000-0000-000000000203','Điểm ngắm cảnh',ST_SetSRID(ST_MakePoint(105.5,21),4326));
insert into trip_search_publications values
('20000000-0000-0000-0000-000000000201','30000000-0000-0000-0000-000000000201','30000000-0000-0000-0000-000000000202'),
('20000000-0000-0000-0000-000000000202','30000000-0000-0000-0000-000000000202','30000000-0000-0000-0000-000000000201');
insert into trip_stops select t.id,i,'private address',ST_SetSRID(ST_MakePoint(case when i=0 then 105 when i=1 then 105.5 else 106 end,21),4326),t.departure_time+i*interval '1 hour' from trips t cross join generate_series(0,2) i where t.id in ('20000000-0000-0000-0000-000000000201','20000000-0000-0000-0000-000000000202');
insert into trip_public_stops values
('20000000-0000-0000-0000-000000000201',0,'30000000-0000-0000-0000-000000000201'),('20000000-0000-0000-0000-000000000201',1,'30000000-0000-0000-0000-000000000203'),('20000000-0000-0000-0000-000000000201',2,'30000000-0000-0000-0000-000000000202'),
('20000000-0000-0000-0000-000000000202',0,'30000000-0000-0000-0000-000000000202'),('20000000-0000-0000-0000-000000000202',1,'30000000-0000-0000-0000-000000000203'),('20000000-0000-0000-0000-000000000202',2,'30000000-0000-0000-0000-000000000201');
insert into seat_layouts values ('10000000-0000-0000-0000-000000000201','A1',1,1),('10000000-0000-0000-0000-000000000201','A2',1,2),('10000000-0000-0000-0000-000000000202','A1',1,1),('10000000-0000-0000-0000-000000000202','A2',1,2);
insert into trip_seats select t.id,s.code from trips t cross join (values('A1'),('A2')) s(code) where t.id in ('20000000-0000-0000-0000-000000000201','20000000-0000-0000-0000-000000000202');
insert into tourism_itineraries(trip_id,title,return_trip_id) values ('20000000-0000-0000-0000-000000000201','Tour A-B','20000000-0000-0000-0000-000000000202');
do $$declare j jsonb; d date:=current_date+1; r date:=current_date+2;
begin
 j:=search_tourism_roundtrip_v1('A','B',d,r,2,false);
 if jsonb_array_length(j->'trips')<>1 then raise exception 'Không tìm được cặp khứ hồi';end if;
 if j->'trips'->0->'returnTrip'->>'id'<>'20000000-0000-0000-0000-000000000202' then raise exception 'Thiếu xe chiều về';end if;
 if j->'trips'->0->'stops'->1->>'name'<>'Điểm ngắm cảnh' then raise exception 'Thiếu điểm tham quan công khai';end if;
 if (j->'trips'->0->>'vehicleType')<>'limousine' then raise exception 'Thiếu loại xe';end if;
 if jsonb_array_length(search_tourism_roundtrip_v1('A','B',d,r,1,true)->'trips')<>0 then raise exception 'Bao xe thiếu khách vẫn được nhận';end if;
 if jsonb_array_length(search_tourism_roundtrip_v1('A','B',d,r,2,true)->'trips')<>1 then raise exception 'Bao xe đủ ghế bị từ chối';end if;
 if jsonb_array_length(search_tourism_roundtrip_v1('B','A',d,r,2,false)->'trips')<>0 then raise exception 'Sai chiều tuyến';end if;
 delete from trip_search_publications where trip_id='20000000-0000-0000-0000-000000000202';
 if jsonb_array_length(search_tourism_roundtrip_v1('A','B',d,r,1,false)->'trips')<>0 then raise exception 'Lộ chuyến chiều về chưa công khai';end if;
end$$;
set local role authenticated;
do $$begin if has_function_privilege(current_user,'public.search_tourism_roundtrip_v1(text,text,date,date,integer,boolean)','EXECUTE') then raise exception 'Lộ RPC công khai';end if;end$$;
reset role;
rollback;
