"use client";
import {useState} from "react";
import {validateTripDraft} from "./trip-draft.mjs";
import {vehicleLayoutFor,vehicleTypes} from "./vehicle-layout.mjs";
import type {TripDraft} from "./trip-draft.mjs";
const initial:TripDraft={service:"passenger",origin:"",destination:"",departure:"",arrival:"",weight:"",volume:"",seats:"7",vehicleType:"seven",returnVehicleType:"seven",kind:"one",returnDeparture:"",stops:""};
const vehicleOptions=vehicleTypes();
export default function TripDraftForm(){
 const [draft,setDraft]=useState(initial);
 const [checked,setChecked]=useState(false);
 const result=validateTripDraft(draft);
 const layout=vehicleLayoutFor(draft.vehicleType,Number(draft.seats));
 const fieldProps=(field:keyof typeof result.errors)=>({
  "aria-invalid":checked&&Boolean(result.errors[field]),
  "aria-describedby":checked&&result.errors[field]?"trip-draft-"+field+"-error":undefined
 });
 function change<K extends keyof TripDraft>(key:K,value:TripDraft[K]){setDraft(prev=>({...prev,[key]:value}));setChecked(false);}
 return <form className="form-grid" onSubmit={e=>{e.preventDefault();setChecked(true);}} noValidate aria-describedby="trip-draft-guidance">
 <p id="trip-draft-guidance" className="full muted">Kiểm tra bản nháp trong bộ nhớ của trang. Chỉ nhập địa danh công cộng, không nhập địa chỉ cá nhân. Không lưu hoặc gửi dữ liệu. Giờ Việt Nam.</p>
 <label className="full">Dịch vụ<select aria-label="Dịch vụ" value={draft.service} onChange={e=>change("service",e.target.value as TripDraft["service"])} {...fieldProps("service")}><option value="passenger">Xe ghép</option><option value="cargo">Ghép hàng</option><option value="tourism">Ghế du lịch</option></select></label>
 <label>Địa danh đi<input maxLength={120} required value={draft.origin} onChange={e=>change("origin",e.target.value)} {...fieldProps("route")}/></label>
 <label>Địa danh đến<input maxLength={120} required value={draft.destination} onChange={e=>change("destination",e.target.value)} {...fieldProps("route")}/></label>
 <label>Ngày giờ đi<input required type="datetime-local" value={draft.departure} onChange={e=>change("departure",e.target.value)} {...fieldProps("time")}/></label>
 <label>Ngày giờ đến<input required type="datetime-local" value={draft.arrival} onChange={e=>change("arrival",e.target.value)} {...fieldProps("time")}/></label>
 {draft.service==="cargo" && (
  <>
   <label>Tải trọng (kg)<input type="number" min="0.01" max="100000" step="0.01" value={draft.weight} onChange={e=>change("weight",e.target.value)} {...fieldProps("capacity")}/></label>
   <label>Thể tích (m³)<input type="number" min="0.01" max="1000" step="0.01" value={draft.volume} onChange={e=>change("volume",e.target.value)} {...fieldProps("capacity")}/></label>
  </>
 )}
 {draft.service!=="cargo" && (
  <>
   <label>Loại xe<select aria-label="Loại xe" value={draft.vehicleType} onChange={e=>{const type=e.target.value as TripDraft["vehicleType"];change("vehicleType",type);change("seats",String(vehicleLayoutFor(type,0)?.capacity??""));}} {...fieldProps("capacity")}>{vehicleOptions.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select></label>
   <label>Số ghế khai thác<input type="number" min="1" max={layout?.capacity??100} step="1" value={draft.seats} onChange={e=>change("seats",e.target.value)} {...fieldProps("capacity")}/></label>
   <section className="full vehicle-preview" aria-label="Sơ đồ ghế tham khảo">
    <div className="vehicle-preview-heading"><strong>{layout?.label??"Loại xe chưa hợp lệ"}</strong><span>{layout?.seats??0}/{layout?.capacity??0} ghế</span></div>
    <div className="vehicle-cabin" role="group" aria-label="Bố trí ghế minh họa, không phải tồn ghế thực">
     <span className="vehicle-driver">Tài xế</span>
     {layout?.rows.map((row,index)=><div className="vehicle-row" key={index}>{row.map(number=><span className="vehicle-seat" key={number} aria-label={"Ghế tham khảo "+number}>{number}</span>)}</div>)}
    </div>
    <p className="muted">Sơ đồ minh họa theo loại xe. Vị trí, số ghế và điều kiện khai thác thực tế phải được nhà xe xác minh; đây không phải dữ liệu xe hoặc tồn ghế.</p>
   </section>
  </>
 )}
 {draft.service==="tourism" && (
  <>
   <label>Hành trình<select aria-label="Hành trình" value={draft.kind} onChange={e=>change("kind",e.target.value as TripDraft["kind"])} {...fieldProps("kind")}><option value="one">Một chiều</option><option value="round">Khứ hồi</option><option value="charter">Bao xe</option></select></label>
   {draft.kind==="round" && <><label>Ngày giờ chiều về<input type="datetime-local" value={draft.returnDeparture} onChange={e=>change("returnDeparture",e.target.value)} {...fieldProps("returnDeparture")}/></label><label>Loại xe chiều về<select aria-label="Loại xe chiều về" value={draft.returnVehicleType} onChange={e=>change("returnVehicleType",e.target.value as TripDraft["returnVehicleType"])} {...fieldProps("returnVehicleType")}>{vehicleOptions.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select></label></>}
   <label className="full">Điểm trung gian (mỗi dòng một địa danh)<textarea className="block w-full rounded-xl border border-gray-300 p-3 mt-2" rows={4} maxLength={968} value={draft.stops} onChange={e=>change("stops",e.target.value)} {...fieldProps("stops")}/></label>
  </>
 )}
 <button className="secondary" type="submit">Kiểm tra bản nháp</button><button className="secondary" type="button" onClick={()=>{setDraft(initial);setChecked(false)}}>Xóa bản nháp</button>
 <div className="full" role="status" aria-live="polite" aria-atomic="true">{checked&&(result.valid?<p className="notice">Cấu trúc bản nháp hợp lệ. Chưa đăng chuyến; cần xác thực và kiểm tra xe tại máy chủ.</p>:<ul className="notice">{Object.entries(result.errors).map(([key,error])=><li key={key} id={"trip-draft-"+key+"-error"}>{error}</li>)}</ul>)}</div>
 </form>;
}
