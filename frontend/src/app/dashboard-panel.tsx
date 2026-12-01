"use client";
import {useState,useEffect} from "react";
import type {Profile} from "./account-session.mjs";
import {loadDashboard} from "./dashboard.mjs";
import type {Dashboard} from "./dashboard.mjs";
const labels:Record<string,string>={pendingBookings:"Đặt chỗ chờ xử lý",confirmedBookings:"Đặt chỗ đã xác nhận",completedBookings:"Chuyến hoàn thành",pendingOrders:"Đơn hàng chờ ghép",matchedOrders:"Đơn đã ghép",deliveredOrders:"Đơn đã giao",openTrips:"Chuyến đang mở",activeTrips:"Chuyến đang chạy",pendingDocuments:"Giấy tờ chờ duyệt",unverifiedUsers:"Hồ sơ chưa xác minh"};
export default function DashboardPanel({base,token,profile}:{base?:string;token:string;profile:Profile}){
 const [data,setData]=useState<Dashboard|null>(null),[loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const c=new AbortController();loadDashboard(base,token,profile.role,{signal:c.signal}).then(v=>{if(!c.signal.aborted){setData(v);setLoading(false)}});return()=>c.abort();},[base,token,profile.role,attempt]);
 if(!profile.isVerified)return null;
 return <section aria-label="Tổng quan hoạt động" className="dashboard-summary"><h2>Tổng quan hoạt động</h2>
 {loading?<p role="status">Đang tải thống kê…</p>:data?<div className="dashboard-grid">{Object.entries(data.metrics).map(([k,v])=><article className="dashboard-metric" key={k}><p>{labels[k]??k}</p><strong>{v.toLocaleString("vi-VN")}</strong></article>)}</div>:<p role="status" className="notice">Chưa xác minh được số liệu. Không hiển thị thống kê giả.</p>}
 <button type="button" className="secondary" disabled={loading} onClick={()=>{setData(null);setLoading(true);setAttempt(n=>n+1)}}>Làm mới thống kê</button></section>;
}
