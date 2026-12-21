"use client";
import {useEffect,useRef,useState} from "react";
import {dashboardFor,registerAccount,signInAccount} from "./account-session.mjs";
import type {Profile,SessionProvider} from "./account-session.mjs";
import DashboardPanel from "./dashboard-panel";
const labels={passenger:"Hành khách",shipper:"Chủ hàng",driver:"Tài xế",admin:"Quản trị viên"};
export default function AccountPanel({provider,base}:{provider?:SessionProvider;base?:string}){
 const [register,setRegister]=useState(false),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[profile,setProfile]=useState<Profile|null>(null);
 const token=useRef<string|null>(null),pending=useRef<AbortController|null>(null);
 useEffect(()=>()=>{pending.current?.abort();if(token.current&&provider)void provider.signOut(token.current).catch(()=>{});token.current=null;},[provider]);
 async function submit(e:React.FormEvent){
  e.preventDefault();if(!provider||!base||busy)return;
  setBusy(true);setMessage("");const c=new AbortController();pending.current=c;
  const secret=password;setPassword("");
  if(register){const r=await registerAccount(provider,email,secret);if(!c.signal.aborted)setMessage(r==="pending"?"Yêu cầu đăng ký đã được tiếp nhận. Kiểm tra email; chưa đăng nhập.":r==="invalid"?"Email hoặc mật khẩu chưa hợp lệ. Mật khẩu đăng ký tối thiểu 12 ký tự.":"Không thể đăng ký.");}
  else{const r=await signInAccount(provider,base,email,secret,{signal:c.signal});
   if(c.signal.aborted){if(r.status==="success")void provider.signOut(r.token).catch(()=>{});return;}
   if(r.status==="success"){token.current=r.token;setProfile(r.profile);setEmail("");}
   else setMessage(r.status==="invalid"?"Email hoặc mật khẩu chưa hợp lệ.":"Không thể xác minh phiên đăng nhập.");
  }
  if(!c.signal.aborted){setBusy(false);pending.current=null;}
 }
 async function logout(){const t=token.current;token.current=null;setProfile(null);setMessage("");if(t&&provider){try{await provider.signOut(t);setMessage("Đã đăng xuất.");}catch{setMessage("Đã xóa phiên trên thiết bị; chưa xác nhận thu hồi phiên máy chủ.");}}}
 if(profile)return <section className="panel"><h1>Tài khoản</h1><p>{profile.fullName} · {labels[profile.role]}</p><p role="status">{profile.isVerified?"Hồ sơ đã xác minh.":"Hồ sơ chưa xác minh; chưa được cấp quyền giao dịch."}</p>{profile.isVerified&&token.current&&<DashboardPanel key={profile.id+":"+profile.role} base={base} token={token.current} profile={profile}/>}<h2>Chức năng của tôi</h2><div className="feature-grid">{dashboardFor(profile).map(label=><button className="secondary" key={label} disabled>{label}</button>)}</div><p className="muted">Chức năng nghiệp vụ còn cần API được nghiệm thu. Nhà xe chưa có vai trò riêng.</p><button className="secondary" onClick={logout}>Đăng xuất</button><p role="status">{message}</p></section>;
 return <section className="panel"><h1>{register?"Đăng ký tài khoản":"Đăng nhập"}</h1>{!provider||!base?<p role="status">Hệ thống xác thực chưa sẵn sàng. Chưa nhập thông tin đăng nhập.</p>:null}
 <div className="flex gap-2 mb-3"><button className="secondary" aria-pressed={!register} disabled={busy} onClick={()=>{setRegister(false);setPassword("");setMessage("")}}>Đăng nhập</button><button className="secondary" aria-pressed={register} disabled={busy||provider?.canRegister===false} onClick={()=>{setRegister(true);setPassword("");setMessage("")}}>Đăng ký</button></div>
 {register&&provider?.canRegister===false&&<p role="status">Đăng ký chưa mở: cần hoàn thiện quy trình tạo hồ sơ và phân vai ở máy chủ.</p>}<form onSubmit={submit} className="form-grid"><fieldset className="full grid gap-3" disabled={!provider||!base||busy||(register&&provider.canRegister===false)}><label>Email<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Mật khẩu<input type="password" required maxLength={128} minLength={register?12:1} autoComplete={register?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary" type="submit" aria-busy={busy}>{busy?"Đang xác minh…":register?"Đăng ký":"Đăng nhập"}</button></fieldset></form>
 <button className="secondary mt-3" disabled>Tiếp tục với Google (chưa kết nối)</button><p role="status">{message}</p></section>;
}
