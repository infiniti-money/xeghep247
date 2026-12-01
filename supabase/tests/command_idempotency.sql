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
do $$declare m uuid:='40000000-0000-0000-0000-000000000081'; s uuid:='00000000-0000-0000-0000-000000000082'; d uuid:='00000000-0000-0000-0000-000000000081'; outsider uuid:='00000000-0000-0000-0000-000000000083'; t uuid:='20000000-0000-0000-0000-000000000081'; c jsonb:=jsonb_build_object('kind','cargo:confirm','matchId',m); cancel jsonb:=jsonb_build_object('kind','cargo:cancel','matchId',m); k text:='request-key-0000001';
begin
 if execute_existing_command_v1(s,k,c)->>'status'<>'accepted' then raise exception 'Biên nhận lỗi';end if;
 if execute_existing_command_v1(s,k,c)->>'id'<>m::text then raise exception 'Gọi lại lỗi';end if;
 if execute_existing_command_v1(s,k,cancel)->>'status'<>'conflict' then raise exception 'Khóa trùng nội dung khác';end if;
 if execute_existing_command_v1(d,k,c)->>'status'<>'accepted' then raise exception 'Phạm vi actor sai';end if;
 if (select available_weight_kg from trips where id=t)<>30 then raise exception 'Trừ tải sai';end if;
 begin perform execute_existing_command_v1(outsider,k,c);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'match_not_found' then raise;end if;end;
 if exists(select 1 from command_receipts where actor_id=outsider) then raise exception 'Không rollback biên nhận';end if;
 if execute_existing_command_v1(s,'request-key-0000002',cancel)->>'status'<>'accepted' then raise exception 'Hủy lỗi';end if;
 if execute_existing_command_v1(s,'request-key-0000002',cancel)->>'status'<>'accepted' or (select available_weight_kg from trips where id=t)<>100 then raise exception 'Hoàn tải lặp';end if;
end $$;
set local role authenticated;
do $$begin if has_table_privilege(current_user,'public.command_receipts','SELECT') or has_function_privilege(current_user,'public.execute_existing_command_v1(uuid,text,jsonb)','EXECUTE') then raise exception 'Lộ biên nhận';end if;end$$;
reset role;
rollback;
