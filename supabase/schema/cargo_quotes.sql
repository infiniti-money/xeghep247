-- Bản nháp SQL nội bộ: báo giá do máy chủ phê duyệt, không tự tính giá.
begin;
create table public.cargo_quotes(
 id uuid primary key default gen_random_uuid(),
 shipper_id uuid not null references public.users(id),
 pickup_place_id uuid not null references public.search_places(id),
 dropoff_place_id uuid not null references public.search_places(id),
 pickup_from timestamptz not null,
 pickup_until timestamptz not null check(pickup_until>=pickup_from),
 weight_kg numeric not null check(weight_kg between 0.01 and 100000 and weight_kg=round(weight_kg,2)),
 volume_m3 numeric not null check(volume_m3 between 0.01 and 1000 and volume_m3=round(volume_m3,2)),
 cargo_type text not null check(length(trim(cargo_type)) between 1 and 80),
 price_vnd bigint not null check(price_vnd between 1 and 1000000000),
 expires_at timestamptz not null,
 order_id uuid unique references public.orders(id),
 check(pickup_place_id<>dropoff_place_id)
);
alter table public.cargo_quotes enable row level security;
revoke all on public.cargo_quotes from public,anon,authenticated,service_role;
grant select,insert on public.cargo_quotes to service_role;
grant update(order_id) on public.cargo_quotes to service_role;
create function public.create_cargo_order_from_quote(p_actor uuid,p_quote uuid)
returns uuid language plpgsql security invoker set search_path=pg_catalog,public,extensions as $$
declare q public.cargo_quotes%rowtype; a public.search_places%rowtype;b public.search_places%rowtype; result uuid;
begin
 if p_actor is null or p_quote is null or not exists(select 1 from public.users where id=p_actor and role='shipper' and is_verified) then raise exception 'forbidden';end if;
 select * into q from public.cargo_quotes where id=p_quote and shipper_id=p_actor for update;
 if not found then raise exception 'quote_not_found';end if;
 -- Cùng báo giá chỉ tạo một đơn, kể cả khi gọi lại sau khi hết hạn.
 if q.order_id is not null then return q.order_id;end if;
 if q.expires_at<=clock_timestamp() or q.pickup_until<=clock_timestamp() then raise exception 'quote_expired';end if;
 select * into a from public.search_places where id=q.pickup_place_id for share;
 select * into b from public.search_places where id=q.dropoff_place_id for share;
 if a.id is null or b.id is null or ST_Equals(a.location,b.location) then raise exception 'invalid_route';end if;
 insert into public.orders(shipper_id,pickup_lat,pickup_lng,pickup_address,dropoff_lat,dropoff_lng,dropoff_address,pickup_from,pickup_until,weight_kg,volume_m3,cargo_type,offered_price)
 values(p_actor,ST_Y(a.location),ST_X(a.location),a.label,ST_Y(b.location),ST_X(b.location),b.label,q.pickup_from,q.pickup_until,q.weight_kg,q.volume_m3,q.cargo_type,q.price_vnd)
 returning id into result;
 insert into public.order_events(order_id,event_type) values(result,'cargo_created');
 update public.cargo_quotes set order_id=result where id=q.id;
 return result;
end $$;
revoke all on function public.create_cargo_order_from_quote(uuid,uuid) from public,anon,authenticated;
grant execute on function public.create_cargo_order_from_quote(uuid,uuid) to service_role;
commit;
