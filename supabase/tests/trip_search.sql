begin;
set local search_path=public,extensions,pg_catalog;
insert into auth.users values ('00000000-0000-0000-0000-000000000091');
insert into users(id,full_name,role,is_verified) values ('00000000-0000-0000-0000-000000000091','Tài xế kiểm thử','driver',true);
insert into vehicles(id,driver_id,license_plate,vehicle_type,max_weight_kg,max_volume_m3) values ('10000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000091','TEST-91','truck',100,2);
insert into trips(id,driver_id,vehicle_id,service_type,origin_address,origin_lat,origin_lng,dest_address,dest_lat,dest_lng,route_polyline,departure_time,estimated_arrival_time,available_weight_kg,available_volume_m3)
values ('20000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000091','10000000-0000-0000-0000-000000000091','cargo','Địa chỉ riêng',21,105,'Địa chỉ riêng',21,106,ST_GeomFromText('LINESTRING(105 21,106 21)',4326),now()+interval '1 day',now()+interval '1 day 2 hours',100,2);
insert into search_places(id,label,location) values ('30000000-0000-0000-0000-000000000091','A',ST_SetSRID(ST_MakePoint(105,21),4326)),('30000000-0000-0000-0000-000000000092','B',ST_SetSRID(ST_MakePoint(106,21),4326));
do $$ declare d date:=((now()+interval '1 day') at time zone 'Asia/Ho_Chi_Minh')::date; j jsonb; begin
if jsonb_array_length(search_trips_v1('cargo','A','B',d,1,1)->'trips')<>0 then raise exception 'Chuyến chưa công khai';end if;
insert into trip_search_publications values ('20000000-0000-0000-0000-000000000091','30000000-0000-0000-0000-000000000091','30000000-0000-0000-0000-000000000092');
j:=search_trips_v1('cargo','A','B',d,100,2);
if jsonb_array_length(j->'trips')<>1 or (j->'trips'->0) ? 'origin_address' or (j->'trips'->0) ? 'route_polyline' then raise exception 'Kết quả không an toàn';end if;
if jsonb_array_length(search_trips_v1('cargo','A','B',d,101,2)->'trips')<>0 or jsonb_array_length(search_trips_v1('cargo','A','B',d,100,3)->'trips')<>0 then raise exception 'Vượt sức chứa';end if;
if jsonb_array_length(search_trips_v1('cargo','B','A',d,1,1)->'trips')<>0 then raise exception 'Sai chiều';end if;
update search_places set location=ST_SetSRID(ST_MakePoint(106,22),4326) where label='B';
if jsonb_array_length(search_trips_v1('cargo','A','B',d,1,1)->'trips')<>0 then raise exception 'Ngoài hành lang';end if;
end $$;
set local role authenticated;
do $$begin
if has_function_privilege(current_user,'public.search_trips_v1(text,text,text,date,numeric,numeric)','EXECUTE') or has_table_privilege(current_user,'public.search_places','SELECT') then raise exception 'Lộ quyền truy cập';end if;
end$$;
reset role;
set local role anon;
do $$begin
if has_function_privilege(current_user,'public.search_trips_v1(text,text,text,date,numeric,numeric)','EXECUTE') or has_table_privilege(current_user,'public.trip_search_publications','SELECT') then raise exception 'Lộ quyền truy cập công khai';end if;
end$$;
reset role;
rollback;
