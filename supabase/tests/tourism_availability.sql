begin;
set local search_path=public,extensions,pg_catalog;
insert into auth.users values ('00000000-0000-0000-0000-000000000071'),('00000000-0000-0000-0000-000000000072');
insert into users(id,full_name,role,is_verified) values ('00000000-0000-0000-0000-000000000071','Tài xế','driver',true),('00000000-0000-0000-0000-000000000072','Khách','passenger',true);
insert into vehicles(id,driver_id,license_plate,vehicle_type,passenger_seats,passenger_eligible) values ('10000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000071','TEST-71','limousine',2,true);
insert into trips(id,driver_id,vehicle_id,service_type,origin_address,origin_lat,origin_lng,dest_address,dest_lat,dest_lng,route_polyline,departure_time,estimated_arrival_time,available_seats)
values ('20000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000071','10000000-0000-0000-0000-000000000071','tourism','Riêng A',21,105,'Riêng B',21,106,ST_GeomFromText('LINESTRING(105 21,106 21)',4326),now()+interval '1 day',now()+interval '1 day 2 hours',2),
('20000000-0000-0000-0000-000000000072','00000000-0000-0000-0000-000000000071','10000000-0000-0000-0000-000000000071','tourism','Riêng B',21,106,'Riêng A',21,105,ST_GeomFromText('LINESTRING(106 21,105 21)',4326),now()+interval '2 days',now()+interval '2 days 2 hours',2);
insert into search_places values ('30000000-0000-0000-0000-000000000071','A',ST_SetSRID(ST_MakePoint(105,21),4326)),('30000000-0000-0000-0000-000000000072','B',ST_SetSRID(ST_MakePoint(106,21),4326)),('30000000-0000-0000-0000-000000000073','C',ST_SetSRID(ST_MakePoint(105.5,21),4326));
insert into trip_search_publications values ('20000000-0000-0000-0000-000000000071','30000000-0000-0000-0000-000000000071','30000000-0000-0000-0000-000000000072'),('20000000-0000-0000-0000-000000000072','30000000-0000-0000-0000-000000000072','30000000-0000-0000-0000-000000000071');
insert into trip_stops select t.id,s.n,'Địa chỉ riêng',ST_SetSRID(ST_MakePoint(105,21),4326),t.departure_time+s.n*interval '1 hour' from trips t cross join generate_series(0,2) s(n) where t.id in ('20000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000072');
insert into trip_public_stops select t.id,s.n,case when s.n=1 then '30000000-0000-0000-0000-000000000073'::uuid when (t.id='20000000-0000-0000-0000-000000000071' and s.n=0) or (t.id='20000000-0000-0000-0000-000000000072' and s.n=2) then '30000000-0000-0000-0000-000000000071'::uuid else '30000000-0000-0000-0000-000000000072'::uuid end from trips t cross join generate_series(0,2) s(n) where t.id in ('20000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000072');
insert into seat_layouts values ('10000000-0000-0000-0000-000000000071','A1',1,1),('10000000-0000-0000-0000-000000000071','A2',1,2);
insert into trip_seats select id,code from trips cross join (values('A1'),('A2')) s(code) where id in ('20000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000072');
insert into tourism_itineraries(trip_id,title,return_trip_id) values ('20000000-0000-0000-0000-000000000071','Khứ hồi','20000000-0000-0000-0000-000000000072');
do $$declare a uuid:='20000000-0000-0000-0000-000000000071'; b uuid:='20000000-0000-0000-0000-000000000072'; passenger uuid:='00000000-0000-0000-0000-000000000072'; booking uuid:='40000000-0000-0000-0000-000000000071'; d date:=((now()+interval '2 days') at time zone 'Asia/Ho_Chi_Minh')::date; detail jsonb;
begin
 detail:=trip_detail_v1(a);
 if detail->>'version'<>'1' or jsonb_array_length(detail->'stops')<>3 then raise exception 'Thiếu chi tiết chuyến công khai';end if;
 if detail->'stops'->0->>'place'<>'A' or detail::text like '%Địa chỉ riêng%' then raise exception 'Lộ địa chỉ riêng hoặc sai điểm dừng';end if;
 if not tourism_roundtrip_available_v1(a,d,2,true) then raise exception 'Khứ hồi trống';end if;
 if tourism_roundtrip_available_v1(a,d+1,1,false) then raise exception 'Sai ngày về';end if;
 insert into passenger_bookings(id,passenger_id,trip_id,service_type,from_stop,to_stop,seats,price_vnd) values(booking,passenger,b,'tourism',0,1,1,100000);
 perform hold_booking_seats(passenger,booking,array['A1']);
 if tourism_roundtrip_available_v1(a,d,2,false) or tourism_roundtrip_available_v1(a,d,1,true) then raise exception 'Vượt ghế chiều về hoặc bao xe';end if;
 if not tourism_roundtrip_available_v1(a,d,1,false) then raise exception 'Mất ghế còn lại';end if;
 if (select count(*) from available_trip_seats_v1(b,1,2) where available)<>2 then raise exception 'Sai đoạn liền kề';end if;
 if (select count(*) from available_trip_seats_v1(b,0,1) where available)<>1 then raise exception 'Sai đoạn chồng lấn';end if;
 update seat_reservations set expires_at=now()-interval '1 second' where booking_id=booking;
 if not tourism_roundtrip_available_v1(a,d,2,true) then raise exception 'Không giải phóng giữ ghế hết hạn khi đọc';end if;
 delete from trip_search_publications where trip_id=b;
 if tourism_roundtrip_available_v1(a,d,1,false) or trip_detail_v1(b) is not null then raise exception 'Lộ chuyến chưa công bố';end if;
end$$;
set local role authenticated;
do $$begin if has_function_privilege(current_user,'public.tourism_roundtrip_available_v1(uuid,date,integer,boolean)','EXECUTE') or has_function_privilege(current_user,'public.trip_detail_v1(uuid)','EXECUTE') or has_function_privilege(current_user,'public.available_trip_seats_v1(uuid,integer,integer)','EXECUTE') or has_table_privilege(current_user,'public.trip_public_stops','SELECT') then raise exception 'Quyền không an toàn';end if;end$$;
reset role;
rollback;
