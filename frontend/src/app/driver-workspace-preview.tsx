"use client";
const areas=[
 {title:"Lịch chạy và chuyến",description:"Lịch xuất bến, điểm đón/trả, chuyến một chiều và xe chiều về."},
 {title:"Phương tiện",description:"Danh sách xe, loại xe, sức chứa và trạng thái khai thác."},
 {title:"Giấy tờ phương tiện",description:"Đăng ký xe, bảo hiểm, đăng kiểm và giấy phép lái xe."},
 {title:"Lịch sử vận hành",description:"Các chuyến đã chạy và sự kiện cần đối soát."}
];
const documents=["Đăng ký xe","Bảo hiểm trách nhiệm dân sự","Đăng kiểm","Giấy phép lái xe"];
export default function DriverWorkspacePreview(){
 return <section className="panel" aria-labelledby="carrier-dashboard-title">
  <h2 id="carrier-dashboard-title">Bảng điều khiển tài xế / nhà xe</h2>
  <p className="notice" role="status">Bản dựng giao diện trước tích hợp API. Chưa xác thực vai trò nhà xe và chưa có dữ liệu phương tiện, chuyến hoặc giấy tờ.</p>
  <div className="workspace-grid">{areas.map(area=><article className="workspace-card" key={area.title}><h3>{area.title}</h3><p>{area.description}</p><div className="workspace-empty" role="status">Chưa có dữ liệu được máy chủ xác minh.</div><button type="button" className="secondary" disabled>Chưa sẵn sàng</button></article>)}</div>
  <section className="vehicle-management" aria-labelledby="carrier-documents-title">
   <h3 id="carrier-documents-title">Hồ sơ và giấy tờ phương tiện</h3>
   <div className="vehicle-document-grid">{documents.map(name=><article className="vehicle-document" key={name}><strong>{name}</strong><span className="document-status">Chưa có dữ liệu</span><button type="button" className="secondary" disabled aria-label={"Tải lên "+name+" · chưa sẵn sàng"}>Tải lên</button></article>)}</div>
   <div className="vehicle-management-actions"><button type="button" className="secondary" disabled>Thêm phương tiện</button><button type="button" className="secondary" disabled>Cập nhật hồ sơ</button></div>
   <p className="muted">Giấy tờ riêng tư không được lưu trong trình duyệt hoặc tải qua URL công khai. Chỉ mở tải lên/tải xuống sau khi API phân quyền, ký URL và nhật ký truy cập được nghiệm thu.</p>
  </section>
 </section>;
}
