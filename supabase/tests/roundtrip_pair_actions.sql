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
do $$declare a uuid:='20000000-0000-0000-0000-000000000071'; b uuid:='20000000-0000-0000-0000-000000000072'; p uuid:='00000000-0000-0000-0000-000000000072'; driver uuid:='00000000-0000-0000-0000-000000000071'; x uuid:='40000000-0000-0000-0000-000000000073'; y uuid:='40000000-0000-0000-0000-000000000074'; z uuid:='40000000-0000-0000-0000-000000000075'; pair uuid;
begin
 insert into passenger_bookings(id,passenger_id,trip_id,service_type,from_stop,to_stop,seats,price_vnd) values(x,p,a,'tourism',0,2,1,100000),(y,p,b,'tourism',0,2,1,100000),(z,p,b,'tourism',0,2,1,100000);
 -- Đơn một chiều phải yêu cầu xác nhận mới sau khi hết hạn.
 perform hold_booking_seats(p,z,array['A2']);
 if confirm_booking_seats(p,z)<>'held' then raise exception 'Xác nhận đơn một chiều lỗi';end if;
 update seat_reservations set expires_at=clock_timestamp()-interval '1 second' where booking_id=z and status='held';
 perform hold_booking_seats(p,z,array['A2']);
 if exists(select 1 from passenger_bookings where id=z and (passenger_confirmed_at is not null or driver_confirmed_at is not null)) then raise exception 'Còn xác nhận cũ của đơn một chiều';end if;
 if confirm_booking_seats(driver,z)<>'held' then raise exception 'Tái sử dụng xác nhận cũ';end if;
 if confirm_booking_seats(p,z)<>'confirmed' then raise exception 'Không xác nhận được lượt giữ mới';end if;
 perform cancel_booking_seats(p,z);
 -- Đơn đã hủy phải bị từ chối trước khi kiểm tra thành viên cặp.
 begin perform register_roundtrip_pair(p,x,z);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'invalid_pair' then raise;end if;end;
 pair:=register_roundtrip_pair(p,x,y);
 if register_roundtrip_pair(p,x,y)<>pair then raise exception 'Cặp không bất biến';end if;
 -- Kiểm tra cặp trùng bằng đơn mới hợp lệ, độc lập với đơn đã hủy.
 insert into passenger_bookings(id,passenger_id,trip_id,service_type,from_stop,to_stop,seats,price_vnd) values('40000000-0000-0000-0000-000000000076',p,b,'tourism',0,2,1,100000);
 begin perform register_roundtrip_pair(p,x,'40000000-0000-0000-0000-000000000076');raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'pair_already_bound' then raise;end if;end;
 begin perform execute_existing_command_v1(p,'pair-test-key-0001',jsonb_build_object('kind','seat:hold','bookingId',x,'seatCodes',jsonb_build_array('A1')));raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'paired_booking_requires_roundtrip' then raise;end if;end;
 begin perform hold_roundtrip_seats(p,x,z,array['A1'],array['A1'],false);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'invalid_pair' then raise;end if;end;
 begin perform cancel_roundtrip_seats(p,x,z);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'invalid_pair' then raise;end if;end;
 begin perform hold_roundtrip_pair(driver,pair,array['A1'],array['A1'],false);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'booking_not_found' then raise;end if;end;
 begin
 perform hold_booking_seats(p,x,array['A1']);
 set constraints roundtrip_booking_state,roundtrip_seat_state,roundtrip_member_state immediate;
 raise exception 'unexpected';
 exception when raise_exception then if sqlerrm<>'paired_booking_requires_roundtrip' then raise;end if;
 end;
 if hold_roundtrip_pair(p,pair,array['A1'],array['A1'],false)<=now() then raise exception 'Giữ cặp lỗi';end if;
 if confirm_roundtrip_pair(p,pair)<>'held' then raise exception 'Xác nhận trước hết hạn lỗi';end if;
 update seat_reservations set expires_at=clock_timestamp()-interval '1 second' where booking_id in(x,y) and status='held';
 if expire_next_roundtrip_pair()<>2 then raise exception 'Dọn cặp thiếu ghế';end if;
 if expire_next_roundtrip_pair()<>0 or expire_roundtrip_pair(pair)<>0 then raise exception 'Dọn lặp không idempotent';end if;
 if exists(select 1 from seat_reservations where booking_id in(x,y) and status in ('held','confirmed')) then raise exception 'Còn ghế sau hết hạn';end if;
 if (select count(*) from passenger_bookings where id in(x,y) and status='requested')<>2 then raise exception 'Không đồng bộ hết hạn';end if;
 if exists(select 1 from passenger_bookings where id in(x,y) and (passenger_confirmed_at is not null or driver_confirmed_at is not null)) then raise exception 'Còn xác nhận của lượt giữ đã hết hạn';end if;
 if hold_roundtrip_pair(p,pair,array['A1'],array['A1'],false)<=now() then raise exception 'Không tái sử dụng được ghế';end if;
 begin perform confirm_booking_seats(p,x);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'paired_booking_requires_roundtrip' then raise;end if;end;
 begin perform confirm_booking_seats(driver,y);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'paired_booking_requires_roundtrip' then raise;end if;end;
 if exists(select 1 from passenger_bookings where id in(x,y) and (passenger_confirmed_at is not null or driver_confirmed_at is not null)) then raise exception 'RPC đơn lẻ thay đổi phê duyệt';end if;
 if confirm_roundtrip_pair(p,pair)<>'held' or (select count(*) from passenger_bookings where id in(x,y) and status='confirmed')<>0 then raise exception 'Xác nhận một chiều';end if;
 begin perform execute_existing_command_v1(p,'pair-test-key-0002',jsonb_build_object('kind','seat:cancel','bookingId',y));raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'paired_booking_requires_roundtrip' then raise;end if;end;
 if confirm_roundtrip_pair(driver,pair)<>'confirmed' or confirm_roundtrip_pair(p,pair)<>'confirmed' then raise exception 'Xác nhận cặp lỗi';end if;
 if (select count(*) from seat_reservations where booking_id in(x,y) and status='confirmed')<>2 then raise exception 'Thiếu ghế xác nhận';end if;
 begin
 perform cancel_booking_seats(p,x);
 set constraints roundtrip_booking_state,roundtrip_seat_state,roundtrip_member_state immediate;
 raise exception 'unexpected';
 exception when raise_exception then if sqlerrm<>'paired_booking_requires_roundtrip' then raise;end if;
 end;
 if not cancel_roundtrip_pair(p,pair) or not cancel_roundtrip_pair(p,pair) then raise exception 'Hủy cặp lỗi';end if;
 if exists(select 1 from seat_reservations where booking_id in(x,y) and status in ('held','confirmed')) then raise exception 'Còn ghế sau hủy';end if;
end $$;
set constraints all immediate;
do $$declare role_name text;begin
 foreach role_name in array array['anon','authenticated'] loop
 if has_function_privilege(role_name,'public.expire_roundtrip_pair(uuid)','EXECUTE') or has_function_privilege(role_name,'public.expire_next_roundtrip_pair()','EXECUTE') then raise exception 'Lộ RPC dọn ghế';end if;
 end loop;
 if not has_function_privilege('service_role','public.expire_next_roundtrip_pair()','EXECUTE') then raise exception 'Thiếu quyền máy chủ';end if;
end $$;
set local role authenticated;
do $$begin if has_function_privilege(current_user,'public.register_roundtrip_pair(uuid,uuid,uuid)','EXECUTE') or has_function_privilege(current_user,'public.confirm_roundtrip_pair(uuid,uuid)','EXECUTE') or has_function_privilege(current_user,'public.hold_roundtrip_pair(uuid,uuid,text[],text[],boolean)','EXECUTE') or has_function_privilege(current_user,'public.cancel_roundtrip_pair(uuid,uuid)','EXECUTE') or has_table_privilege(current_user,'public.roundtrip_pair_members','SELECT') then raise exception 'Lộ cặp đơn';end if;end$$;
reset role;
rollback;
