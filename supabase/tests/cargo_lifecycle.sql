begin;
set local search_path=public,extensions,pg_catalog;
insert into auth.users values ('00000000-0000-0000-0000-000000000081'),('00000000-0000-0000-0000-000000000082'),('00000000-0000-0000-0000-000000000083');
insert into users(id,full_name,role,is_verified) values ('00000000-0000-0000-0000-000000000081','Tài xế','driver',true),('00000000-0000-0000-0000-000000000082','Chủ hàng','shipper',true),('00000000-0000-0000-0000-000000000083','Chủ hàng khác','shipper',true);
insert into vehicles(id,driver_id,license_plate,vehicle_type,max_weight_kg,max_volume_m3) values ('10000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000081','TEST-81','truck',100,2);
insert into trips(id,driver_id,vehicle_id,service_type,origin_address,origin_lat,origin_lng,dest_address,dest_lat,dest_lng,route_polyline,departure_time,estimated_arrival_time,available_weight_kg,available_volume_m3) values ('20000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000081','10000000-0000-0000-0000-000000000081','cargo','A',21,105,'B',21,106,ST_GeomFromText('LINESTRING(105 21,106 21)',4326),now()+interval '1 day',now()+interval '1 day 2 hours',100,2);
insert into orders(id,shipper_id,pickup_lat,pickup_lng,pickup_address,dropoff_lat,dropoff_lng,dropoff_address,pickup_from,pickup_until,weight_kg,volume_m3,cargo_type,offered_price)
values ('30000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000082',21,105.25,'A',21,105.75,'B',now()+interval '23 hours',now()+interval '26 hours',70,1.5,'box',100000),
('30000000-0000-0000-0000-000000000082','00000000-0000-0000-0000-000000000083',21,105.25,'A',21,105.75,'B',now()+interval '23 hours',now()+interval '26 hours',70,1.5,'box',100000);
insert into matches(id,order_id,trip_id) values ('40000000-0000-0000-0000-000000000081','30000000-0000-0000-0000-000000000081','20000000-0000-0000-0000-000000000081'),('40000000-0000-0000-0000-000000000082','30000000-0000-0000-0000-000000000082','20000000-0000-0000-0000-000000000081');
do $$
declare m uuid:='40000000-0000-0000-0000-000000000081'; m2 uuid:='40000000-0000-0000-0000-000000000082'; d uuid:='00000000-0000-0000-0000-000000000081'; s uuid:='00000000-0000-0000-0000-000000000082'; outsider uuid:='00000000-0000-0000-0000-000000000083'; t uuid:='20000000-0000-0000-0000-000000000081'; o uuid:='30000000-0000-0000-0000-000000000081';
begin
 begin perform confirm_cargo_match(outsider,m);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'match_not_found' then raise;end if;end;
 if confirm_cargo_match(s,m)<>'requested' or (select available_weight_kg from trips where id=t)<>100 then raise exception 'Trừ tải sớm';end if;
 if confirm_cargo_match(d,m)<>'confirmed' or confirm_cargo_match(s,m)<>'confirmed' then raise exception 'Xác nhận không lặp an toàn';end if;
 if (select available_weight_kg from trips where id=t)<>30 or (select available_volume_m3 from trips where id=t)<>0.5 then raise exception 'Sai sức chứa';end if;
 if (select count(*) from order_events where order_id=o and event_type='cargo_matched')<>1 then raise exception 'Sự kiện trùng';end if;
 begin perform confirm_cargo_match(outsider,m2);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'trip_unavailable' then raise;end if;end;
 begin perform cancel_cargo_match(d,m);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'match_not_found' then raise;end if;end;
 if not cancel_cargo_match(s,m) or not cancel_cargo_match(s,m) then raise exception 'Hủy thất bại';end if;
 if (select available_weight_kg from trips where id=t)<>100 or (select available_volume_m3 from trips where id=t)<>2 then raise exception 'Hoàn tải sai';end if;
 if (select count(*) from order_events where order_id=o and event_type='cargo_cancelled')<>1 then raise exception 'Sự kiện hủy trùng';end if;
 if confirm_cargo_match(outsider,m2)<>'requested' or confirm_cargo_match(d,m2)<>'confirmed' then raise exception 'Không sử dụng lại được tải';end if;
end $$;
set local role authenticated;
do $$begin
 if has_function_privilege(current_user,'public.confirm_cargo_match(uuid,uuid)','EXECUTE') or has_function_privilege(current_user,'public.cancel_cargo_match(uuid,uuid)','EXECUTE') then raise exception 'RPC mở cho client';end if;
end$$;
reset role;
set local role anon;
do $$begin
 if has_function_privilege(current_user,'public.confirm_cargo_match(uuid,uuid)','EXECUTE') then raise exception 'RPC công khai';end if;
end$$;
reset role;
rollback;
