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
 <p role="status" aria-live="polite">{loading?"Đang tải lịch trình…":!detail?"Chưa xác minh được lịch trình từ máy chủ.":""}</p>
 {detail&&<><h3>Lịch trình theo thứ tự</h3><ol className="trip-stops">{detail.stops.map(s=><li key={s.index}><strong>{s.place}</strong><span>{format(s.eta)}</span></li>)}</ol>
 {detail.service!=="cargo"&&<><h3>Chọn chặng và sơ đồ ghế</h3><div className="form-grid"><label>Điểm đón<select value={from} onChange={e=>changeSegment(Number(e.target.value),-1)}><option value={-1}>Chọn điểm đón</option>{detail.stops.slice(0,-1).map(s=><option key={s.index} value={s.index}>{s.place}</option>)}</select></label>
 <label>Điểm trả<select value={to} disabled={from<0} onChange={e=>changeSegment(from,Number(e.target.value))}><option value={-1}>Chọn điểm trả</option>{detail.stops.filter(s=>s.index>from).map(s=><option key={s.index} value={s.index}>{s.place}</option>)}</select></label></div>
 <p role="status" aria-live="polite" aria-atomic="true">{from<0?"Chọn điểm đón và điểm trả để kiểm tra sơ đồ ghế của đúng chặng.":to<=from?"Chọn điểm trả nằm sau điểm đón.":seatLoading?"Đang tải tồn ghế theo chặng…":!inventory?"Không có dữ liệu tồn ghế đã được máy chủ xác minh cho chặng này.":inventory.seats.length===0?"Máy chủ chưa cung cấp sơ đồ ghế cho chặng này.":`Dữ liệu ghế theo chặng đã xác minh · Đã chọn ${selected.length}/${Math.max(1,quantity)} ghế.`}</p>
 {inventory&&inventory.seats.length>0&&<><div className="seat-legend" aria-label="Chú giải sơ đồ ghế"><span><i className="seat-key available"/> Còn chỗ</span><span><i className="seat-key occupied"/> Đã có người</span><span><i className="seat-key chosen"/> Đang chọn</span></div><div className="seat-cabin" role="group" aria-label="Sơ đồ ghế theo chặng đã xác minh"><p className="cabin-front">Đầu xe</p><div className="grid gap-2" style={{gridTemplateColumns:"repeat(6,minmax(0,1fr))"}}>{inventory.seats.map(s=><button key={s.code} type="button" className={"seat "+(selected.includes(s.code)?"chosen":"")} style={{gridColumn:s.column,gridRow:s.row}} aria-label={"Ghế "+s.code+(s.available?", còn chỗ":", đã có người")} aria-pressed={selected.includes(s.code)} disabled={!s.available} onClick={()=>setSelected(old=>toggleSeat(old,s,quantity))}>{s.code}</button>)}</div></div><p className="muted">Chọn ghế chỉ là thao tác xem trước. Chưa giữ chỗ, chưa trừ sức chứa và chưa tạo giao dịch.</p></>}
 </>}
 </>}
 <button className="primary" disabled>Chưa mở đặt chuyến</button></section>;
}
