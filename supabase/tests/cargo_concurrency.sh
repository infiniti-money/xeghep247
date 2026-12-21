#!/usr/bin/env bash
set -euo pipefail
: "${DB_CONTAINER:?}"
db() { docker exec -i "$DB_CONTAINER" psql -X -v ON_ERROR_STOP=1 -U postgres -d xeghep_test "$@"; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
db <<'SQL'
begin;
set local search_path=public,extensions,pg_catalog;
insert into auth.users values
 ('00000000-0000-0000-0000-000000000091'),
 ('00000000-0000-0000-0000-000000000092'),
 ('00000000-0000-0000-0000-000000000093');
insert into users(id,full_name,role,is_verified) values
 ('00000000-0000-0000-0000-000000000091','Tài xế đồng thời','driver',true),
 ('00000000-0000-0000-0000-000000000092','Chủ hàng A','shipper',true),
 ('00000000-0000-0000-0000-000000000093','Chủ hàng B','shipper',true);
insert into vehicles(id,driver_id,license_plate,vehicle_type,max_weight_kg,max_volume_m3)
 values ('10000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000091','CARGO-91','truck',100,2);
insert into trips(id,driver_id,vehicle_id,service_type,origin_address,origin_lat,origin_lng,dest_address,dest_lat,dest_lng,route_polyline,departure_time,estimated_arrival_time,available_weight_kg,available_volume_m3)
 values ('20000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000091','10000000-0000-0000-0000-000000000091','cargo','A',21,105,'B',21,106,ST_GeomFromText('LINESTRING(105 21,106 21)',4326),now()+interval '1 day',now()+interval '1 day 2 hours',100,2);
insert into orders(id,shipper_id,pickup_lat,pickup_lng,pickup_address,dropoff_lat,dropoff_lng,dropoff_address,pickup_from,pickup_until,weight_kg,volume_m3,cargo_type,offered_price)
 values
 ('30000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000092',21,105.25,'A',21,105.75,'B',now()+interval '23 hours',now()+interval '26 hours',70,1.5,'box',100000),
 ('30000000-0000-0000-0000-000000000092','00000000-0000-0000-0000-000000000093',21,105.25,'A',21,105.75,'B',now()+interval '23 hours',now()+interval '26 hours',70,1.5,'box',100000);
insert into matches(id,order_id,trip_id) values
 ('40000000-0000-0000-0000-000000000091','30000000-0000-0000-0000-000000000091','20000000-0000-0000-0000-000000000091'),
 ('40000000-0000-0000-0000-000000000092','30000000-0000-0000-0000-000000000092','20000000-0000-0000-0000-000000000091');
select confirm_cargo_match('00000000-0000-0000-0000-000000000092','40000000-0000-0000-0000-000000000091');
select confirm_cargo_match('00000000-0000-0000-0000-000000000093','40000000-0000-0000-0000-000000000092');
commit;
SQL
# Hai phiên cùng xác nhận phía tài xế; khóa trip phải cho đúng một đơn 70 kg / 1,5 m³ thắng.
for n in 1 2; do
 (db -Atc "set lock_timeout='10s'; select confirm_cargo_match('00000000-0000-0000-0000-000000000091','40000000-0000-0000-0000-00000000009$n')" >"$tmp/$n.out" 2>"$tmp/$n.err") &
 eval "pid$n=$!"
done
set +e
wait "$pid1"; s1=$?
wait "$pid2"; s2=$?
set -e
if [[ $s1 -eq 0 && $s2 -eq 0 ]] || [[ $s1 -ne 0 && $s2 -ne 0 ]]; then
 echo "Expected exactly one concurrent cargo confirmation to succeed."
 cat "$tmp"/*.out "$tmp"/*.err
 exit 1
fi
db <<'SQL'
do $$
begin
 if (select count(*) from orders where id in ('30000000-0000-0000-0000-000000000091','30000000-0000-0000-0000-000000000092') and status='matched')<>1 then raise exception 'Cargo allocation was not exclusive'; end if;
 if (select available_weight_kg from trips where id='20000000-0000-0000-0000-000000000091')<>30 then raise exception 'Wrong remaining weight'; end if;
 if (select available_volume_m3 from trips where id='20000000-0000-0000-0000-000000000091')<>0.5 then raise exception 'Wrong remaining volume'; end if;
 if (select count(*) from order_events where order_id in ('30000000-0000-0000-0000-000000000091','30000000-0000-0000-0000-000000000092') and event_type='cargo_matched')<>1 then raise exception 'Duplicate cargo match event'; end if;
end $$;
SQL
echo 'Concurrent cargo confirmation: exactly one match committed; kg/m3 capacity remained consistent.'
