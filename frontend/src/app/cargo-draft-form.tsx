"use client";
import {useState} from "react";
import {validateCargoDraft} from "./cargo-draft.mjs";
import type {CargoDraft} from "./cargo-draft.mjs";
const initial:CargoDraft={pickup:"",dropoff:"",from:"",until:"",weight:"",volume:"",cargoType:""};
export default function CargoDraftForm(){
 const [draft,setDraft]=useState(initial),[checked,setChecked]=useState(false);
 const result=validateCargoDraft(draft);
 function change(k:keyof CargoDraft,v:string){setDraft(p=>({...p,[k]:v}));setChecked(false);}
 const fieldError=(field:keyof typeof result.errors)=>checked&&result.errors[field]?<span className="field-error" id={`cargo-${field}-error`}>{result.errors[field]}</span>:null;
 const fieldProps=(field:keyof typeof result.errors)=>({
  "aria-invalid":checked&&Boolean(result.errors[field]),
  "aria-describedby":checked&&result.errors[field]?`cargo-${field}-error`:undefined
 });
 return <section className="panel" aria-labelledby="cargo-draft-title"><h2 id="cargo-draft-title">Đăng hàng cần vận chuyển</h2>
 <p className="muted">Bản nháp chỉ trong bộ nhớ. Nhập địa danh công cộng, không nhập địa chỉ riêng, số điện thoại hoặc thông tin người nhận. Giờ Việt Nam.</p>
 <form className="form-grid" noValidate onSubmit={e=>{e.preventDefault();setChecked(true)}}>
 <label>Địa danh lấy hàng<input maxLength={120} value={draft.pickup} onChange={e=>change("pickup",e.target.value)} {...fieldProps("route")}/></label>
 <label>Địa danh giao hàng<input maxLength={120} value={draft.dropoff} onChange={e=>change("dropoff",e.target.value)} {...fieldProps("route")}/></label>
 {fieldError("route")}
 <label>Lấy hàng từ<input type="datetime-local" value={draft.from} onChange={e=>change("from",e.target.value)} {...fieldProps("time")}/></label>
 <label>Lấy hàng đến<input type="datetime-local" value={draft.until} onChange={e=>change("until",e.target.value)} {...fieldProps("time")}/></label>
 {fieldError("time")}
 <label>Khối lượng hàng (kg)<input type="number" min="0.01" max="100000" step="0.01" value={draft.weight} onChange={e=>change("weight",e.target.value)} {...fieldProps("capacity")}/></label>
 <label>Thể tích hàng (m³)<input type="number" min="0.01" max="1000" step="0.01" value={draft.volume} onChange={e=>change("volume",e.target.value)} {...fieldProps("capacity")}/></label>
 {fieldError("capacity")}
 <label className="full">Loại hàng<input maxLength={80} value={draft.cargoType} onChange={e=>change("cargoType",e.target.value)} {...fieldProps("cargoType")}/></label>
 {fieldError("cargoType")}
 <button className="secondary" type="submit">Kiểm tra bản nháp hàng</button><button className="secondary" type="button" onClick={()=>{setDraft(initial);setChecked(false)}}>Xóa bản nháp hàng</button>
 <div className="full" aria-live="polite">{checked&&(result.valid?<p className="notice">Bản nháp hàng hợp lệ. Chưa tạo đơn hàng.</p>:<p className="notice" role="status">Có thông tin chưa hợp lệ. Hãy sửa các trường được đánh dấu.</p>)}</div>
 <p className="full muted">Giá cước chưa xác minh; chưa nhận đơn thật.</p><button className="primary full" type="button" disabled>Gửi yêu cầu vận chuyển</button>
 </form></section>;
}
