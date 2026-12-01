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
do $$declare s uuid:='00000000-0000-0000-0000-000000000082'; d uuid:='00000000-0000-0000-0000-000000000081'; o uuid:='00000000-0000-0000-0000-000000000083'; m jsonb;
begin
 m:=dashboard_summary_v1(s,'shipper');
 if m->'metrics' is distinct from '{"pendingOrders":1,"matchedOrders":0,"deliveredOrders":0}'::jsonb then raise exception 'Lộ đơn người khác hoặc đếm sai';end if;
 if dashboard_summary_v1(d,'driver')->'metrics' is distinct from '{"openTrips":1,"activeTrips":0,"pendingDocuments":0}'::jsonb then raise exception 'Thống kê tài xế sai';end if;
 begin perform dashboard_summary_v1(s,'admin');raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'forbidden' then raise;end if;end;
 update users set is_verified=false where id=o;
 begin perform dashboard_summary_v1(o,'shipper');raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'forbidden' then raise;end if;end;
 update users set role='admin',is_verified=true where id=o;
 if (dashboard_summary_v1(o,'admin')->'metrics'->>'openTrips')::int<1 then raise exception 'Thống kê admin sai';end if;
end $$;
set local role authenticated;
do $$begin if has_function_privilege(current_user,'public.dashboard_summary_v1(uuid,text)','EXECUTE') then raise exception 'Lộ RPC';end if;end$$;
reset role;
set local role anon;
do $$begin if has_function_privilege(current_user,'public.dashboard_summary_v1(uuid,text)','EXECUTE') then raise exception 'Lộ RPC';end if;end$$;
reset role;
rollback;
