#!/usr/bin/env bash
set -euo pipefail
: "${DB_CONTAINER:?}"
psql_ci(){ docker exec -i "$DB_CONTAINER" psql -X -v ON_ERROR_STOP=1 -U postgres -d xeghep_test "$@"; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
psql_ci <<'SQL'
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

insert into passenger_bookings(id,passenger_id,trip_id,service_type,from_stop,to_stop,seats,price_vnd) values
('40000000-0000-0000-0000-000000000073','00000000-0000-0000-0000-000000000072','20000000-0000-0000-0000-000000000071','tourism',0,2,1,100000),
('40000000-0000-0000-0000-000000000074','00000000-0000-0000-0000-000000000072','20000000-0000-0000-0000-000000000072','tourism',0,2,1,100000);
select register_roundtrip_pair('00000000-0000-0000-0000-000000000072','40000000-0000-0000-0000-000000000073','40000000-0000-0000-0000-000000000074');
select hold_roundtrip_pair('00000000-0000-0000-0000-000000000072',pair_id,array['A1'],array['A1']) from roundtrip_pair_members where booking_id='40000000-0000-0000-0000-000000000073';
update seat_reservations set expires_at=clock_timestamp()-interval '1 second' where booking_id in ('40000000-0000-0000-0000-000000000073','40000000-0000-0000-0000-000000000074');
commit;
SQL
# Hai kết nối độc lập cùng dọn một cặp; tổng số ghế giải phóng phải đúng 2.
for i in 1 2; do
 (psql_ci -At -c "set lock_timeout='10s'; select expire_roundtrip_pair(pair_id) from roundtrip_pair_members where booking_id='40000000-0000-0000-0000-000000000073'" > "$tmp/$i") &
 if [[ $i == 1 ]]; then p1=$!; else p2=$!; fi
done
wait "$p1"; wait "$p2"
test "$(cat "$tmp/1" "$tmp/2" | grep -E '^[0-9]+$' | sort | paste -sd, -)" = "0,2"
psql_ci <<'SQL'
do $$begin
 if (select count(*) from passenger_bookings where id in ('40000000-0000-0000-0000-000000000073','40000000-0000-0000-0000-000000000074') and status='requested')<>2 then raise exception 'Cặp chưa hoàn sức chứa';end if;
end$$;
SQL
