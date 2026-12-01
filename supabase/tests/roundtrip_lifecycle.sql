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
do $$declare a uuid:='20000000-0000-0000-0000-000000000071'; b uuid:='20000000-0000-0000-0000-000000000072'; p uuid:='00000000-0000-0000-0000-000000000072'; x uuid:='40000000-0000-0000-0000-000000000073'; y uuid:='40000000-0000-0000-0000-000000000074'; z uuid:='40000000-0000-0000-0000-000000000075'; d timestamptz;
begin
 insert into passenger_bookings(id,passenger_id,trip_id,service_type,from_stop,to_stop,seats,price_vnd) values(x,p,a,'tourism',0,2,2,100000),(y,p,b,'tourism',0,2,2,100000),(z,p,b,'tourism',0,1,1,100000);
 perform hold_booking_seats(p,z,array['A1']);
 begin
  perform hold_roundtrip_seats(p,x,y,array['A1','A2'],array['A1','A2'],true);
  raise exception 'unexpected_success';
 exception when exclusion_violation then null; when raise_exception then if sqlerrm<>'capacity_exceeded' then raise;end if;
 end;
 if exists(select 1 from seat_reservations where booking_id=x) or (select status from passenger_bookings where id=x)<>'requested' then raise exception 'Không rollback chiều đi';end if;
 perform cancel_booking_seats(p,z);
 d:=hold_roundtrip_seats(p,x,y,array['A1','A2'],array['A1','A2'],true);
 if d<=now() or (select count(*) from seat_reservations where booking_id in(x,y) and status='held' and expires_at=d)<>4 then raise exception 'Giữ hai chiều thất bại';end if;
 if hold_roundtrip_seats(p,x,y,array['A1','A2'],array['A1','A2'],true)<>d then raise exception 'Giữ lặp sai';end if;
 if not cancel_roundtrip_seats(p,x,y) or not cancel_roundtrip_seats(p,x,y) then raise exception 'Hủy lặp sai';end if;
 if exists(select 1 from seat_reservations where booking_id in(x,y) and status in ('held','confirmed')) then raise exception 'Còn giữ ghế';end if;
end$$;
set local role authenticated;
do $$begin if has_function_privilege(current_user,'public.hold_roundtrip_seats(uuid,uuid,uuid,text[],text[],boolean)','EXECUTE') then raise exception 'RPC mở cho client';end if;end$$;
reset role;
rollback;
