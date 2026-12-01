"use client";
import {useEffect,useState} from "react";
import type {SearchTrip} from "./trip-search.mjs";
import {decodeDetail,decodeSeats,loadTripData,toggleSeat} from "./trip-detail.mjs";
import type {Detail,Inventory} from "./trip-detail.mjs";
const format=(s:string)=>new Intl.DateTimeFormat("vi-VN",{dateStyle:"short",timeStyle:"short",timeZone:"Asia/Ho_Chi_Minh"}).format(new Date(s));
export default function TripDetailPanel({trip,quantity,onClose}:{trip:SearchTrip;quantity:number;onClose:()=>void}){
 const [detail,setDetail]=useState<Detail|null>(null),[loading,setLoading]=useState(true);
 const [from,setFrom]=useState(-1),[to,setTo]=useState(-1);
 const [inventory,setInventory]=useState<Inventory|null>(null),[seatLoading,setSeatLoading]=useState(false),[selected,setSelected]=useState<string[]>([]);
 useEffect(()=>{const c=new AbortController();loadTripData(process.env.NEXT_PUBLIC_API_URL,"/trips/detail",{id:trip.id},v=>decodeDetail(v,trip.id),{signal:c.signal}).then(d=>{if(!c.signal.aborted){setDetail(d?.service===trip.service?d:null);setLoading(false);}});return()=>c.abort();},[trip.id,trip.service]);
 useEffect(()=>{if(!detail||detail.service==="cargo"||from<0||to<=from)return;
 const c=new AbortController();loadTripData(process.env.NEXT_PUBLIC_API_URL,"/trips/seats",{id:trip.id,from,to},v=>decodeSeats(v,trip.id,from,to),{signal:c.signal}).then(d=>{if(!c.signal.aborted){setInventory(d);setSeatLoading(false);}});return()=>c.abort();},[detail,trip.id,from,to]);
 function changeSegment(a:number,b:number){setFrom(a);setTo(b);setSelected([]);setInventory(null);setSeatLoading(a>=0&&b>a);}
 return <section className="panel" aria-labelledby="trip-detail-title"><h2 id="trip-detail-title">Chi tiết chuyến</h2><button type="button" className="secondary" onClick={onClose}>Quay lại kết quả</button>
 <p>Khởi hành: {format(trip.departureTime)}</p><p>Dự kiến đến: {format(trip.arrivalTime)}</p>
 <p role="status">{loading?"Đang tải lịch trình…":!detail?"Chưa xác minh được lịch trình.":""}</p>
 {detail&&<><ol className="grid gap-2">{detail.stops.map(s=><li key={s.index}>{s.place} · {format(s.eta)}</li>)}</ol>
 {detail.service!=="cargo"&&<><h3>Chọn chặng và ghế</h3><div className="form-grid"><label>Điểm đón<select value={from} onChange={e=>changeSegment(Number(e.target.value),-1)}><option value={-1}>Chọn điểm đón</option>{detail.stops.slice(0,-1).map(s=><option key={s.index} value={s.index}>{s.place}</option>)}</select></label>
 <label>Điểm trả<select value={to} disabled={from<0} onChange={e=>changeSegment(from,Number(e.target.value))}><option value={-1}>Chọn điểm trả</option>{detail.stops.filter(s=>s.index>from).map(s=><option key={s.index} value={s.index}>{s.place}</option>)}</select></label></div>
 <p role="status">{seatLoading?"Đang tải tồn ghế…":from>=0&&to>from&&!inventory?"Chưa xác minh được tồn ghế.":""}</p>
 {inventory&&<><p>Chỉ chọn ghế để tham khảo; chưa giữ chỗ. Đã chọn {selected.length}/{quantity}.</p><div className="seat-cabin"><p className="cabin-front">Đầu xe</p><div className="grid gap-2" style={{gridTemplateColumns:"repeat(6,minmax(0,1fr))"}}>{inventory.seats.map(s=><button key={s.code} type="button" className={"seat "+(selected.includes(s.code)?"chosen":"")} style={{gridColumn:s.column,gridRow:s.row}} aria-label={"Ghế "+s.code} aria-pressed={selected.includes(s.code)} disabled={!s.available} onClick={()=>setSelected(old=>toggleSeat(old,s,quantity))}>{s.code}</button>)}</div></div>{inventory.seats.length===0&&<p>Không có ghế trong dữ liệu đã nhận.</p>}</>}
 </>}</>}
 <button className="primary" disabled>Chưa mở đặt chuyến</button></section>;
}
