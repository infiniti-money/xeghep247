import {expect,test} from "@playwright/test";

test("Bản nháp ghép hàng giữ dữ liệu khi hai địa danh trùng nhau",async({page})=>{
 const writes:string[]=[];
 await page.route("**/*",route=>{
  const request=route.request();
  if(!["GET","HEAD"].includes(request.method())){
   writes.push(request.method());
   return route.abort();
  }
  return new URL(request.url()).hostname==="127.0.0.1"?route.continue():route.abort();
 });
 await page.goto("/");
 await page.getByRole("button",{name:/Gửi hàng/}).click();
 const form=page.getByRole("region",{name:"Đăng hàng cần vận chuyển"});
 const pickup=form.getByLabel("Địa danh lấy hàng"),dropoff=form.getByLabel("Địa danh giao hàng");
 await pickup.fill("Hà Nội");
 await dropoff.fill("Hà   Nội");
 await form.getByLabel("Lấy hàng từ").fill("2099-01-01T07:00");
 await form.getByLabel("Lấy hàng đến").fill("2099-01-01T10:00");
 await form.getByLabel("Khối lượng hàng (kg)").fill("20.5");
 await form.getByLabel("Thể tích hàng (m³)").fill("0.25");
 await form.getByLabel("Loại hàng").fill("Hộp mẫu");
 const check=form.getByRole("button",{name:"Kiểm tra bản nháp hàng"});
 await check.click();
 const error=form.getByText("Nhập hai địa danh công cộng khác nhau, tối đa 120 ký tự.");
 await expect(error).toBeVisible();
 await expect(pickup).toHaveValue("Hà Nội");
 await expect(dropoff).toHaveValue("Hà   Nội");
 await dropoff.fill("Huế");
 await check.click();
 await expect(error).toBeHidden();
 await expect(form.getByText("Bản nháp hàng hợp lệ. Chưa tạo đơn hàng.")).toBeVisible();
 await expect(form.getByRole("button",{name:"Gửi yêu cầu vận chuyển"})).toBeDisabled();
 expect(writes).toEqual([]);
});
