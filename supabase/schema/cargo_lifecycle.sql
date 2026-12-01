-- Giao dịch ghép hàng chỉ được gọi từ máy chủ xác thực.
begin;
alter table public.matches add column shipper_confirmed_at timestamptz, add column driver_confirmed_at timestamptz;
-- Khóa đơn trước, rồi chuyến và đề nghị. Mọi thao tác ghép/hủy phải giữ thứ tự này.
create function public.confirm_cargo_match(p_actor uuid,p_match uuid)
returns text language plpgsql security invoker set search_path=pg_catalog,public,extensions as $$
declare m public.matches%rowtype; o public.orders%rowtype; t public.trips%rowtype;
begin
 select * into m from public.matches where id=p_match;
 if not found then raise exception 'match_not_found';end if;
 select * into o from public.orders where id=m.order_id for update;
 select * into t from public.trips where id=m.trip_id for update;
 select * into m from public.matches where id=p_match for update;
 if not found or p_actor is null or (p_actor<>o.shipper_id and p_actor<>t.driver_id) or o.shipper_id=t.driver_id then raise exception 'match_not_found';end if;
 if m.status='confirmed' and o.status='matched' and o.trip_id=t.id then return 'confirmed';end if;
 if m.status<>'requested' or o.status<>'pending' or o.trip_id is not null then raise exception 'match_state';end if;
 if not exists(select 1 from public.users where id=t.driver_id and role='driver' and is_verified) then raise exception 'trip_unavailable';end if;
 -- Dùng cùng quy tắc ghép tuyến/ETA/sức chứa đã có, trong khi giữ khóa chuyến.
 if not exists(select 1 from public.cargo_candidates(o.id,o.shipper_id) c where c.trip_id=t.id) then raise exception 'trip_unavailable';end if;
 update public.matches set
 shipper_confirmed_at=case when p_actor=o.shipper_id then coalesce(shipper_confirmed_at,clock_timestamp()) else shipper_confirmed_at end,
 driver_confirmed_at=case when p_actor=t.driver_id then coalesce(driver_confirmed_at,clock_timestamp()) else driver_confirmed_at end
 where id=m.id returning * into m;
 if m.shipper_confirmed_at is null or m.driver_confirmed_at is null then return 'requested';end if;
 update public.trips set available_weight_kg=available_weight_kg-o.weight_kg,available_volume_m3=available_volume_m3-o.volume_m3
 where id=t.id and available_weight_kg>=o.weight_kg and available_volume_m3>=o.volume_m3;
 if not found then raise exception 'capacity_exceeded';end if;
 update public.orders set status='matched',trip_id=t.id where id=o.id;
 update public.matches set status='confirmed' where id=m.id;
 update public.matches set status='rejected' where order_id=o.id and id<>m.id and status='requested';
 insert into public.order_events(order_id,event_type) values(o.id,'cargo_matched');
 return 'confirmed';
end $$;
create function public.cancel_cargo_match(p_actor uuid,p_match uuid)
returns boolean language plpgsql security invoker set search_path=pg_catalog,public as $$
declare m public.matches%rowtype; o public.orders%rowtype; t public.trips%rowtype; v public.vehicles%rowtype;
begin
 select * into m from public.matches where id=p_match;
 if not found then raise exception 'match_not_found';end if;
 select * into o from public.orders where id=m.order_id for update;
 select * into t from public.trips where id=m.trip_id for update;
 select * into m from public.matches where id=p_match for update;
 if not found or p_actor is null or p_actor<>o.shipper_id then raise exception 'match_not_found';end if;
 if m.status='cancelled' then return true;end if;
 if m.status='requested' and o.status='pending' then
  update public.matches set status='cancelled' where id=m.id;
  return true;
 end if;
 if m.status<>'confirmed' or o.status<>'matched' or o.trip_id is distinct from t.id or t.status<>'open' or t.departure_time<=clock_timestamp() then raise exception 'match_state';end if;
 select * into v from public.vehicles where id=t.vehicle_id for share;
 if t.available_weight_kg+o.weight_kg>v.max_weight_kg or t.available_volume_m3+o.volume_m3>v.max_volume_m3 then raise exception 'capacity_inconsistent';end if;
 update public.trips set available_weight_kg=available_weight_kg+o.weight_kg,available_volume_m3=available_volume_m3+o.volume_m3 where id=t.id;
 update public.orders set status='cancelled' where id=o.id;
 update public.matches set status='cancelled' where id=m.id;
 insert into public.order_events(order_id,event_type) values(o.id,'cargo_cancelled');
 return true;
end $$;
revoke all on function public.confirm_cargo_match(uuid,uuid),public.cancel_cargo_match(uuid,uuid) from public,anon,authenticated;
grant execute on function public.confirm_cargo_match(uuid,uuid),public.cancel_cargo_match(uuid,uuid) to service_role;
commit;
