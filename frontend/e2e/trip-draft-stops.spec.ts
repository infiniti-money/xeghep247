import {expect,test} from "@playwright/test";

test.use({viewport:{width:390,height:844}});

test("Bản nháp du lịch báo lỗi điểm thứ chín và giữ nội dung",async({page})=>{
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
 await page.getByRole("navigation",{name:"Điều hướng chính"}).getByRole("button",{name:"Đăng chuyến",exact:true}).click();
 await page.getByLabel("Dịch vụ",{exact:true}).selectOption("tourism");
 await page.getByLabel("Hành trình",{exact:true}).selectOption("round");
 await page.getByLabel("Loại xe",{exact:true}).selectOption("sixteen");
 await page.getByLabel("Số ghế khai thác",{exact:true}).fill("16");
 await page.getByLabel("Địa danh đi").fill("Hà Nội");
 await page.getByLabel("Địa danh đến").fill("Huế");
 await page.getByLabel("Ngày giờ đi",{exact:true}).fill("2028-02-29T07:00");
 await page.getByLabel("Ngày giờ đến",{exact:true}).fill("2028-02-29T18:00");
 await page.getByLabel("Ngày giờ chiều về").fill("2028-02-29T18:00");
 const stops=page.getByLabel("Điểm trung gian (mỗi dòng một địa danh)");
 const firstEight=["Hà Nam","Ninh Bình","Thanh Hóa","Vinh","Hà Tĩnh","Đồng Hới","Đông Hà","Quảng Trị"].join("\n");
 const check=page.getByRole("button",{name:"Kiểm tra bản nháp",exact:true}),valid=page.getByText(/Cấu trúc bản nháp hợp lệ/);
 await stops.fill(firstEight);
 await check.click();
 await expect(valid).toBeVisible();
 await stops.fill(firstEight+"\nPhong Điền");
 await check.click();
 await expect(stops).toHaveAttribute("aria-invalid","true");
 await expect(stops).toHaveAccessibleDescription("Tối đa 8 điểm trung gian, không trùng nhau hoặc hai đầu tuyến.");
 await expect(stops).toHaveValue(firstEight+"\nPhong Điền");
 await expect(valid).toBeHidden();
 await stops.fill(firstEight);
 await check.click();
 await expect(valid).toBeVisible();
 await expect(stops).not.toHaveAttribute("aria-invalid","true");
 const origin=page.getByLabel("Địa danh đi");
 const destination=page.getByLabel("Địa danh đến");
 await destination.fill("Hà Nội");
 await check.click();
 await expect(origin).toHaveAttribute("aria-invalid","true");
 await expect(destination).toHaveAttribute("aria-invalid","true");
 await expect(origin).toHaveAccessibleDescription("Nhập hai địa danh công cộng khác nhau (tối đa 120 ký tự).");
 await destination.fill("Huế");
 await check.click();
 await expect(origin).not.toHaveAttribute("aria-invalid","true");
 await expect(destination).not.toHaveAttribute("aria-invalid","true");
 const publish=page.locator("section.panel").filter({has:page.getByRole("heading",{name:"Đăng chuyến xe"})}).getByRole("button",{name:"Đăng chuyến",exact:true});
 await expect(publish).toBeDisabled();
 expect(writes).toEqual([]);
});
