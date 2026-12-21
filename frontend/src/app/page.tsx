"use client";
import {useState,useEffect,useRef} from "react";
import {searchTrips} from "./trip-search.mjs";
import {searchStatusMessage} from "./search-status.mjs";
import {normalizePlaceName} from "./route-normalize.mjs";
import type {SearchTrip} from "./trip-search.mjs";
const formatTime=(value:string)=>new Intl.DateTimeFormat("vi-VN",{dateStyle:"short",timeStyle:"short",timeZone:"Asia/Ho_Chi_Minh"}).format(new Date(value));
import {checkApi} from "./api-health.mjs";
import TripDraftForm from "./trip-draft-form";
import CargoDraftForm from "./cargo-draft-form";
import AccountPanel from "./account-panel";
import TripDetailPanel from "./trip-detail-panel";
import DriverWorkspacePreview from "./driver-workspace-preview";
import {createSupabaseSessionProvider} from "./supabase-session.mjs";
type Mode="passenger"|"cargo"|"tourism";
type View="home"|"activity"|"driver"|"account";
const modes:{id:Mode;title:string;desc:string;icon:string}[]=[{id:"passenger",title:"Xe ghép",desc:"Đi chung, đưa đón tận nơi",icon:"🚗"},{id:"cargo",title:"Gửi hàng",desc:"Ghép hàng dọc tuyến",icon:"📦"},{id:"tourism",title:"Ghế du lịch",desc:"Ghép đoàn, limousine",icon:"🚌"}];
const nav:{id:View;label:string;icon:string}[]=[{id:"home",label:"Trang chủ",icon:"⌂"},{id:"activity",label:"Chuyến của tôi",icon:"▤"},{id:"driver",label:"Đăng chuyến",icon:"＋"},{id:"account",label:"Tài khoản",icon:"◎"}];
const sessionProvider=createSupabaseSessionProvider({NEXT_PUBLIC_SUPABASE_URL:process.env.NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,NEXT_PUBLIC_SUPABASE_ANON_KEY:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY});
const apiBase=process.env.NEXT_PUBLIC_API_URL;
export default function Home(){
 const [mode,setMode]=useState<Mode>("passenger"),[view,setView]=useState<View>("home");
 const [origin,setOrigin]=useState(""),[destination,setDestination]=useState(""),[date,setDate]=useState(""),[quantity,setQuantity]=useState("1"),[volume,setVolume]=useState("0.1"),[round,setRound]=useState(false),[returnDate,setReturnDate]=useState("");
 const [message,setMessage]=useState("");
 const [loading,setLoading]=useState(false);
 const [results,setResults]=useState<SearchTrip[]|null>(null);
 const [selectedTrip,setSelectedTrip]=useState<SearchTrip|null>(null);
 const pending=useRef<AbortController|null>(null);
 const routeDraft=useRef({origin:"",destination:""});
 useEffect(()=>()=>pending.current?.abort(),[]);
 const [apiStatus,setApiStatus]=useState("checking");
 useEffect(()=>{let active=true;checkApi(process.env.NEXT_PUBLIC_API_URL).then(status=>{if(active)setApiStatus(status)});return()=>{active=false}},[]);
 function reset(){pending.current?.abort();pending.current=null;setLoading(false);setMessage("");setResults(null);setSelectedTrip(null);}
 function changeMode(m:Mode){setMode(m);setQuantity("1");setRound(false);reset();}
 function go(v:View){setView(v);reset();}
 async function search(e:React.FormEvent){e.preventDefault();reset();if(!origin.trim()||!destination.trim()||normalizePlaceName(origin)===normalizePlaceName(destination)){setMessage("Vui lòng nhập hai địa điểm khác nhau.");return;}if(round&&mode==="tourism"&&returnDate<date){setMessage("Ngày về phải từ ngày đi trở đi.");return;}const controller=new AbortController();pending.current=controller;setLoading(true);
 const status=await searchTrips(process.env.NEXT_PUBLIC_API_URL,{service:mode,origin:origin.trim(),destination:destination.trim(),date,quantity,volume:mode==="cargo"?volume:undefined,returnDate:mode==="tourism"&&round?returnDate:undefined},{signal:controller.signal});
 if(pending.current!==controller)return;
 pending.current=null;setLoading(false);
 if(typeof status!=="string"){setResults(status.trips);return;}
 setMessage(searchStatusMessage(status));}
 return <div className="app-shell"><header className="topbar"><a className="brand" href="#" onClick={e=>{e.preventDefault();go("home")}}><span className="brand-mark">X</span><span>XeGhép<span className="brand-accent">247</span><small>Đi cùng nhau, tiết kiệm hơn</small></span></a><span className="demo-tag">ĐANG PHÁT TRIỂN</span></header>
 <main className="content">
 <div className="notice" role="note"><strong>Dịch vụ chưa mở</strong> · {apiStatus==="checking"?"Đang kiểm tra kết nối.":apiStatus==="ready"?"API báo sẵn sàng; chức năng nghiệp vụ chưa được kết nối.":apiStatus==="database_unavailable"?"API chưa có cơ sở dữ liệu sẵn sàng.":apiStatus==="unconfigured"?"Chưa cấu hình API.":"Không thể kết nối API."} Chưa nhận đặt xe hoặc đăng chuyến.</div>
 {view==="home"&&<><section className="hero"><div className="eyebrow">DI CHUYỂN THÔNG MINH</div><h1>Mọi hành trình,<br/>đều có bạn đồng hành.</h1><p>Ghép người, ghép hàng, ghép ghế du lịch trên cùng một nền tảng.</p><div className="hero-road" aria-hidden="true">🚗 ━ ━ ━ 📍</div></section>
 <div className="service-grid">{modes.map(m=><button key={m.id} type="button" aria-pressed={m.id===mode} className={"service "+(m.id===mode?"active":"")} onClick={()=>changeMode(m.id)}><span className="service-icon">{m.icon}</span><strong>{m.title}</strong><small>{m.desc}</small></button>)}</div>
 <section className="panel"><h2>Tìm chuyến phù hợp</h2><form onSubmit={search} className="form-grid">
 <label>Điểm đón / lấy hàng<input required value={origin} onChange={e=>{routeDraft.current.origin=e.target.value;setOrigin(e.target.value);reset()}} placeholder="Ví dụ: Hà Nội"/></label>
 <label>Điểm đến / trả hàng<input required value={destination} onChange={e=>{routeDraft.current.destination=e.target.value;setDestination(e.target.value);reset()}} placeholder="Ví dụ: Hưng Yên"/></label>
 <button type="button" className="secondary full route-swap" aria-label="Đổi điểm đi và điểm đến" onClick={()=>{const nextOrigin=routeDraft.current.destination;const nextDestination=routeDraft.current.origin;routeDraft.current={origin:nextOrigin,destination:nextDestination};setOrigin(nextOrigin);setDestination(nextDestination);reset();}}>⇄ Đổi chiều</button>
 <label>Ngày đi<input required type="date" value={date} onChange={e=>{setDate(e.target.value);reset()}}/></label>
 <label>{mode==="cargo"?"Khối lượng (kg)":"Số hành khách"}<input required type="number" min={mode==="cargo"?0.1:1} max={mode==="cargo"?10000:16} step={mode==="cargo"?0.1:1} value={quantity} onChange={e=>{setQuantity(e.target.value);reset()}}/></label>
 {mode==="cargo"&&<label>Thể tích (m³)<input required type="number" min="0.01" max="100000" step="0.01" value={volume} onChange={e=>{setVolume(e.target.value);reset()}}/></label>}
 {mode==="tourism"&&<label>Hành trình<select value={round?"round":"one"} onChange={e=>{setRound(e.target.value==="round");reset()}}><option value="one">Một chiều</option><option value="round">Khứ hồi</option></select></label>}
 {mode==="tourism"&&round&&<label>Ngày về<input type="date" required min={date} value={returnDate} onChange={e=>{setReturnDate(e.target.value);reset()}}/></label>}
 <button className="primary full" type="submit" disabled={loading} aria-busy={loading}>{loading?"Đang tìm chuyến…":"⌕ Tìm chuyến"}</button></form>{loading&&<p id="search-loading" className="notice" role="status" aria-live="polite" aria-atomic="true">Đang tìm chuyến phù hợp, vui lòng chờ…</p>}
 </section>
 {results!==null&&<section className="panel" aria-labelledby="result-title"><h2 id="result-title">Kết quả tìm chuyến</h2><p role="status">{results.length===0?"Không tìm thấy chuyến phù hợp.":`Tìm thấy ${results.length} chuyến phù hợp.`}</p>
 {results.length>0&&<><p>Giá cước và tình trạng chỗ cần được xác nhận. Chưa nhận đặt chuyến.</p><ul className="grid gap-3" aria-label="Danh sách chuyến">{results.map(trip=><li key={trip.id} className="notice"><strong>{modes.find(m=>m.id===trip.service)?.title}</strong><p>Khởi hành: {formatTime(trip.departureTime)}</p><p>Dự kiến đến: {formatTime(trip.arrivalTime)}</p><button type="button" className="secondary" onClick={()=>setSelectedTrip(trip)}>Xem chi tiết</button><button className="primary" disabled>Chưa mở đặt chuyến</button></li>)}</ul></>}
 </section>}
 {selectedTrip&&<TripDetailPanel key={selectedTrip.id} trip={selectedTrip} quantity={Number(quantity)} onClose={()=>setSelectedTrip(null)}/>}
 {mode==="cargo"&&<CargoDraftForm/>}
 <section className="panel"><h2>Khám phá dịch vụ</h2><div className="feature-grid">{["Xe tiện chuyến","Bao xe riêng","Gửi hàng liên tỉnh","Ghép đoàn du lịch","Xe chiều về","Đưa đón sân bay"].map(x=><span key={x}>{x}</span>)}</div></section></>}
 {view==="activity"&&<section className="panel"><h1>Chuyến của tôi</h1><p>Đăng nhập khi hệ thống xác thực sẵn sàng để xem lịch sử chuyến.</p></section>}
 {view==="driver"&&<section className="panel"><h1>Đăng chuyến xe</h1><p role="status">Chưa thể đăng chuyến. Cần kết nối tài khoản và API vận hành.</p><DriverWorkspacePreview/><TripDraftForm/><button className="primary" disabled>Đăng chuyến</button></section>}
 {view==="account"&&<AccountPanel provider={sessionProvider} base={apiBase}/>}
 <div id={message?"search-error":undefined} role={message?"alert":"status"} aria-live={message?"assertive":"polite"} aria-atomic="true">{message&&<p className="notice">{message}</p>}</div>
 <footer>XeGhép247 · Hệ thống đang phát triển · Chưa nhận giao dịch.</footer></main>
 <nav className="bottom-nav" aria-label="Điều hướng chính">{nav.map(n=><button key={n.id} aria-current={view===n.id?"page":undefined} className={view===n.id?"current":""} onClick={()=>go(n.id)}><span aria-hidden="true">{n.icon}</span><small>{n.label}</small></button>)}</nav></div>
}
