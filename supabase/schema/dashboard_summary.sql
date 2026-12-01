-- Chỉ máy chủ xác thực được gọi RPC. Tự đối chiếu vai trò trong database.
begin;
create function public.dashboard_summary_v1(p_actor uuid,p_role text)
returns jsonb language plpgsql stable security invoker set search_path=pg_catalog,public as $$
declare r text; metrics jsonb;
begin
 select role into r from public.users where id=p_actor and is_verified;
 if not found or r is distinct from p_role then raise exception 'forbidden';end if;
 case r
 when 'passenger' then
 select jsonb_build_object('pendingBookings',count(*) filter(where status in ('requested','held')),'confirmedBookings',count(*) filter(where status='confirmed'),'completedBookings',count(*) filter(where status='completed')) into metrics from public.passenger_bookings where passenger_id=p_actor;
 when 'shipper' then
 select jsonb_build_object('pendingOrders',count(*) filter(where status='pending'),'matchedOrders',count(*) filter(where status in ('matched','picked_up')),'deliveredOrders',count(*) filter(where status='delivered')) into metrics from public.orders where shipper_id=p_actor;
 when 'driver' then
 select jsonb_build_object('openTrips',count(*) filter(where status='open'),'activeTrips',count(*) filter(where status='in_progress'),'pendingDocuments',(select count(*) from public.vehicle_documents d join public.vehicles v on v.id=d.vehicle_id where v.driver_id=p_actor and d.status='pending')) into metrics from public.trips where driver_id=p_actor;
 when 'admin' then
 select jsonb_build_object('pendingDocuments',(select count(*) from public.vehicle_documents where status='pending'),'unverifiedUsers',(select count(*) from public.users where not is_verified),'openTrips',(select count(*) from public.trips where status='open')) into metrics;
 else raise exception 'forbidden';
 end case;
 return jsonb_build_object('version',1,'role',r,'metrics',metrics);
end $$;
revoke all on function public.dashboard_summary_v1(uuid,text) from public,anon,authenticated;
grant execute on function public.dashboard_summary_v1(uuid,text) to service_role;
commit;
