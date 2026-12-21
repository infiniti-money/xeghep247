"use client";
import {useState} from "react";
type Role="passenger"|"shipper"|"driver"|"admin";
const dashboards:Record<Role,{label:string;heading:string;areas:{title:string;description:string}[]}>={
 passenger:{label:"Hành khách",heading:"Bảng điều khiển hành khách",areas:[{title:"Đặt chỗ của tôi",description:"Theo dõi yêu cầu đặt chỗ và trạng thái xác nhận hai bên."},{title:"Hành trình đã đi",description:"Lịch sử chuyến chỉ xuất hiện khi máy chủ xác minh quyền sở hữu."},{title:"Ghế theo từng chặng",description:"Xem lại lựa chọn chặng và trạng thái chỗ được xác minh."}]},
 shipper:{label:"Chủ hàng",heading:"Bảng điều khiển chủ hàng",areas:[{title:"Đơn hàng",description:"Theo dõi đơn chờ ghép, đã ghép, đang vận chuyển và đã giao."},{title:"Báo giá và tải hàng",description:"Quản lý kg, m³, hành lý và xác nhận của hai bên."},{title:"Lịch sử giao hàng",description:"Đối soát hành trình và trạng thái giao theo quyền sở hữu."}]},
 driver:{label:"Tài xế / nhà xe",heading:"Bảng điều khiển tài xế / nhà xe",areas:[{title:"Lịch chạy và chuyến",description:"Lịch xuất bến, điểm đón/trả, chuyến một chiều và xe chiều về."},{title:"Phương tiện",description:"Danh sách xe, loại xe, sức chứa và trạng thái khai thác."},{title:"Lịch sử vận hành",description:"Các chuyến đã chạy và sự kiện cần đối soát."}]},
 admin:{label:"Quản trị",heading:"Bảng điều khiển quản trị",areas:[{title:"Duyệt hồ sơ và giấy tờ",description:"Kiểm tra trạng thái hồ sơ; tài liệu riêng tư chỉ được tải qua quyền máy chủ."},{title:"Giám sát dịch vụ",description:"Theo dõi trạng thái chuyến, đơn hàng, đặt chỗ và cảnh báo."},{title:"Nhật ký quản trị",description:"Tra cứu sự kiện kiểm toán theo phạm vi được phân quyền."}]}
};
const documents=["Đăng ký xe","Bảo hiểm trách nhiệm dân sự","Đăng kiểm","Giấy phép lái xe"];
export default function DriverWorkspacePreview(){
 const [role,setRole]=useState<Role>("driver");
 const dashboard=dashboards[role];
 return <section className="panel" aria-labelledby="carrier-dashboard-title">
  <h2 id="carrier-dashboard-title">{dashboard.heading}</h2>
  <p className="notice" role="status">Xem trước cấu trúc giao diện, không cấp quyền và không hiển thị dữ liệu thật. API/Auth chưa sẵn sàng.</p>
  <div className="workspace-tabs" role="group" aria-label="Chọn cấu trúc dashboard">{(Object.entries(dashboards) as [Role,typeof dashboards[Role]][]).map(([key,value])=><button key={key} type="button" className="secondary" aria-pressed={role===key} onClick={()=>setRole(key)}>{value.label}</button>)}</div>
  <div className="workspace-grid">{dashboard.areas.map(area=><article className="workspace-card" key={area.title}><h3>{area.title}</h3><p>{area.description}</p><div className="workspace-empty" role="status">Chưa có dữ liệu được máy chủ xác minh.</div><button type="button" className="secondary" disabled>Chưa sẵn sàng</button></article>)}</div>
  {role==="driver"&&<section className="vehicle-management" aria-labelledby="carrier-documents-title">
   <h3 id="carrier-documents-title">Hồ sơ và giấy tờ phương tiện</h3>
   <div className="vehicle-document-grid">{documents.map(name=><article className="vehicle-document" key={name}><strong>{name}</strong><span className="document-status">Chưa có dữ liệu</span><button type="button" className="secondary" disabled aria-label={"Tải lên "+name+" · chưa sẵn sàng"}>Tải lên</button></article>)}</div>
   <div className="vehicle-management-actions"><button type="button" className="secondary" disabled>Thêm phương tiện</button><button type="button" className="secondary" disabled>Cập nhật hồ sơ</button></div>
   <p className="muted">Giấy tờ riêng tư không được lưu trong trình duyệt hoặc tải qua URL công khai. Chỉ mở tải lên/tải xuống sau khi API phân quyền, ký URL và nhật ký truy cập được nghiệm thu.</p>
  </section>}
  {role==="admin"&&<p className="muted">Quản trị chỉ xem tổng quan được phân quyền; không mở tài liệu riêng tư hoặc thao tác duyệt khi chưa có API.</p>}
 </section>;
}
