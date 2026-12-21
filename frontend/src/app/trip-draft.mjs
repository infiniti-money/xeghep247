import { vehicleLayoutFor } from "./vehicle-layout.mjs";
const normalized=s=>s.normalize("NFC").trim().toLocaleLowerCase("vi");
function validTime(s){
 if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s))return false;
 const d=new Date(s+":00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,16)===s;
}
const place=s=>typeof s==="string"&&s.trim().length>=1&&s.trim().length<=120;
function amount(s,max,integer=false){
 return typeof s==="string"&&/^\d+(\.\d{1,2})?$/.test(s)&&Number(s)>0&&Number(s)<=max&&(!integer||Number.isInteger(Number(s)));
}
// Chỉ chuẩn hóa dữ liệu bản nháp; không tạo chuyến, không cấp quyền.
export function validateTripDraft(input){
 const errors={};
 if(!["cargo","passenger","tourism"].includes(input.service))errors.service="Loại dịch vụ không hợp lệ.";
 if(!place(input.origin)||!place(input.destination)||normalized(input.origin)===normalized(input.destination))errors.route="Nhập hai địa danh công cộng khác nhau (tối đa 120 ký tự).";
 if(!validTime(input.departure)||!validTime(input.arrival)||input.arrival<=input.departure)errors.time="Giờ đến phải sau giờ đi và ngày giờ phải hợp lệ.";
 if(input.service==="cargo"){
  if(!amount(input.weight,100000)||!amount(input.volume,1000))errors.capacity="Nhập tải trọng 0–100.000 kg và thể tích 0–1.000 m³, lớn hơn 0.";
 }else{
  const layout=vehicleLayoutFor(input.vehicleType,Number(input.seats));
  if(!layout||!amount(input.seats,layout.capacity,true))errors.capacity="Số ghế phải là số nguyên dương và không vượt sức chứa của loại xe đã chọn.";
 }
 if(input.service==="tourism"){
  if(!["one","round","charter"].includes(input.kind))errors.kind="Kiểu hành trình không hợp lệ.";
  if(input.kind==="round"&&(!validTime(input.returnDeparture)||input.returnDeparture<input.arrival))errors.returnDeparture="Giờ về phải từ thời điểm đến trở đi.";
  if(input.kind==="round"&&!vehicleLayoutFor(input.returnVehicleType,1))errors.returnVehicleType="Chọn loại xe chiều về hợp lệ.";
  const stops=typeof input.stops==="string"?input.stops.split("\n").map(s=>s.trim()).filter(Boolean):[];
  const names=[input.origin,...stops,input.destination].filter(place).map(normalized);
  if(stops.length>8||stops.some(s=>!place(s))||new Set(names).size!==names.length)errors.stops="Tối đa 8 điểm trung gian, không trùng nhau hoặc hai đầu tuyến.";
 }
 return {valid:Object.keys(errors).length===0,errors};
}
