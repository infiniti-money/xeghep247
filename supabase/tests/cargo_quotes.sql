begin;
set local search_path=public,extensions,pg_catalog;
insert into auth.users values ('00000000-0000-0000-0000-000000000061'),('00000000-0000-0000-0000-000000000062');
insert into users(id,full_name,role,is_verified) values ('00000000-0000-0000-0000-000000000061','Chủ hàng','shipper',true),('00000000-0000-0000-0000-000000000062','Chủ hàng khác','shipper',true);
insert into search_places values ('30000000-0000-0000-0000-000000000061','Điểm kiểm thử A',ST_SetSRID(ST_MakePoint(105,21),4326)),('30000000-0000-0000-0000-000000000062','Điểm kiểm thử B',ST_SetSRID(ST_MakePoint(106,21),4326));
insert into cargo_quotes(id,shipper_id,pickup_place_id,dropoff_place_id,pickup_from,pickup_until,weight_kg,volume_m3,cargo_type,price_vnd,expires_at)
values ('40000000-0000-0000-0000-000000000061','00000000-0000-0000-0000-000000000061','30000000-0000-0000-0000-000000000061','30000000-0000-0000-0000-000000000062',now()+interval '1 day',now()+interval '2 days',20,0.25,'Hộp',125000,now()+interval '1 hour'),
('40000000-0000-0000-0000-000000000062','00000000-0000-0000-0000-000000000061','30000000-0000-0000-0000-000000000061','30000000-0000-0000-0000-000000000062',now()+interval '1 day',now()+interval '2 days',20,0.25,'Hộp',125000,now()-interval '1 second');
do $$declare actor uuid:='00000000-0000-0000-0000-000000000061';other uuid:='00000000-0000-0000-0000-000000000062';q uuid:='40000000-0000-0000-0000-000000000061';expired uuid:='40000000-0000-0000-0000-000000000062';o uuid;
begin
 begin perform create_cargo_order_from_quote(other,q);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'quote_not_found' then raise;end if;end;
 begin perform create_cargo_order_from_quote(actor,expired);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'quote_expired' then raise;end if;end;
 o:=create_cargo_order_from_quote(actor,q);
 if create_cargo_order_from_quote(actor,q)<>o then raise exception 'Đơn trùng';end if;
 if (select count(*) from orders where shipper_id=actor)<>1 or (select count(*) from order_events where order_id=o and event_type='cargo_created')<>1 then raise exception 'Ghi trùng';end if;
 if not exists(select 1 from orders where id=o and offered_price=125000 and weight_kg=20 and volume_m3=0.25 and status='pending' and pickup_lng=105 and dropoff_lng=106) then raise exception 'Sai dữ liệu báo giá';end if;
 update users set is_verified=false where id=actor;
 begin perform create_cargo_order_from_quote(actor,q);raise exception 'unexpected';exception when raise_exception then if sqlerrm<>'forbidden' then raise;end if;end;
end $$;
set local role authenticated;
do $$begin if has_table_privilege(current_user,'public.cargo_quotes','SELECT') or has_function_privilege(current_user,'public.create_cargo_order_from_quote(uuid,uuid)','EXECUTE') then raise exception 'Lộ quyền báo giá';end if;end$$;
reset role;
rollback;
