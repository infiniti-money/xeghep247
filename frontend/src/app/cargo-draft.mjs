const place=s=>typeof s==="string"&&s.trim().length>=1&&s.length<=120;
const normalize=s=>s.normalize("NFC").trim().replace(/\s+/gu," ").toLocaleLowerCase("vi");
const validTime=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+":00Z"))&&new Date(s+":00Z").toISOString().slice(0,16)===s;
const amount=(s,max)=>typeof s==="string"&&/^\d+(\.\d{1,2})?$/.test(s)&&Number(s)>0&&Number(s)<=max;
// Chỉ kiểm tra bản nháp; không định giá, không tạo đơn hoặc lưu dữ liệu cá nhân.
export function validateCargoDraft(d){
 const errors={};
 if(!place(d.pickup)||!place(d.dropoff)||normalize(d.pickup)===normalize(d.dropoff))errors.route="Nhập hai địa danh công cộng khác nhau, tối đa 120 ký tự.";
 if(!validTime(d.from)||!validTime(d.until)||d.until<d.from)errors.time="Khung giờ lấy hàng không hợp lệ.";
 if(!amount(d.weight,100000)||!amount(d.volume,1000))errors.capacity="Khối lượng phải từ 0,01 đến 100.000 kg; thể tích từ 0,01 đến 1.000 m³.";
 if(typeof d.cargoType!=="string"||!d.cargoType.trim()||d.cargoType.length>80)errors.cargoType="Nhập loại hàng, tối đa 80 ký tự.";
 return {valid:Object.keys(errors).length===0,errors};
}
