import {expect,test} from "@playwright/test";

test("Bản nháp chuyến hiển thị sơ đồ xe và giới hạn ghế theo loại xe",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/");
 await page.getByRole("navigation",{name:"Điều hướng chính"}).getByRole("button",{name:"Đăng chuyến",exact:true}).click();
 await expect(page.getByRole("region",{name:"Sơ đồ ghế tham khảo"})).toBeVisible();
 await expect(page.getByRole("group",{name:"Bố trí ghế minh họa, không phải tồn ghế thực"}).getByText("7",{exact:true})).toHaveCount(1);
 await page.getByLabel("Loại xe").selectOption("limousine");
 await expect(page.getByLabel("Số ghế khai thác")).toHaveValue("9");
 await expect(page.getByRole("region",{name:"Sơ đồ ghế tham khảo"})).toContainText("Limousine 9 chỗ");
 await expect(page.getByRole("region",{name:"Sơ đồ ghế tham khảo"}).locator(".vehicle-seat")).toHaveCount(9);
 await page.getByLabel("Số ghế khai thác").fill("10");
 await page.getByRole("button",{name:"Kiểm tra bản nháp"}).click();
 await expect(page.getByLabel("Số ghế khai thác")).toHaveAttribute("aria-invalid","true");
 await expect(page.getByText(/không vượt sức chứa của loại xe/)).toBeVisible();
 await page.getByLabel("Số ghế khai thác").fill("9");
 await page.getByRole("button",{name:"Kiểm tra bản nháp"}).click();
 await expect(page.getByText(/không vượt sức chứa của loại xe/)).toBeHidden();
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});
  const dimensions=await page.locator("html").evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));
  expect(dimensions.scroll,`tràn ngang ở ${width}px`).toBeLessThanOrEqual(dimensions.client);
 }
});

test("Du lịch nhiều điểm, khứ hồi và xe chiều về chỉ là bản nháp",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/");
 await page.getByRole("navigation",{name:"Điều hướng chính"}).getByRole("button",{name:"Đăng chuyến",exact:true}).click();
 await page.getByLabel("Dịch vụ").selectOption("tourism");
 await page.getByLabel("Địa danh đi").fill("Hà Nội");
 await page.getByLabel("Địa danh đến").fill("Huế");
 await page.getByLabel("Ngày giờ đi").fill("2027-01-01T07:00");
 await page.getByLabel("Ngày giờ đến").fill("2027-01-01T18:00");
 await page.getByLabel("Hành trình").selectOption("round");
 await page.getByLabel("Ngày giờ chiều về").fill("2027-01-02T08:00");
 await page.getByLabel("Loại xe chiều về").selectOption("limousine");
 await page.getByLabel("Điểm trung gian (mỗi dòng một địa danh)").fill("Thanh Hóa\nVinh");
 await page.getByRole("button",{name:"Kiểm tra bản nháp"}).click();
 await expect(page.getByText("Cấu trúc bản nháp hợp lệ. Chưa đăng chuyến; cần xác thực và kiểm tra xe tại máy chủ.")).toBeVisible();
 const publish=page.locator("section.panel").filter({has:page.getByRole("heading",{name:"Đăng chuyến xe"})}).getByRole("button",{name:"Đăng chuyến",exact:true});
 await expect(publish).toBeDisabled();
});

test("Giao diện tìm chuyến chuyển đổi đúng ba dịch vụ và không nhận giao dịch",async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto("/");
 for(const [label,expected] of [["Xe ghép","Số hành khách"],["Gửi hàng","Khối lượng (kg)"],["Ghế du lịch","Số hành khách"]]){
  await page.getByRole("button",{name:new RegExp(label)}).first().click();
  await expect(page.getByLabel(expected)).toBeVisible();
 }
 await expect(page.getByText(/Dịch vụ chưa mở/)).toBeVisible();
 const dimensions=await page.locator("html").evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));
 expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
});

test("Dashboard bốn vai trò hiển thị rỗng và không cấp quyền",async({page})=>{
 await page.goto("/");
 await page.getByRole("navigation",{name:"Điều hướng chính"}).getByRole("button",{name:"Đăng chuyến",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Bảng điều khiển tài xế / nhà xe"})).toBeVisible();
 const selector=page.getByRole("group",{name:"Chọn cấu trúc dashboard"});
 for(const [role,heading] of [["Hành khách","Bảng điều khiển hành khách"],["Chủ hàng","Bảng điều khiển chủ hàng"],["Quản trị","Bảng điều khiển quản trị"],["Tài xế / nhà xe","Bảng điều khiển tài xế / nhà xe"]]){
  const button=selector.getByRole("button",{name:role,exact:true});
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("heading",{name:heading})).toBeVisible();
  await expect(page.getByText("Chưa có dữ liệu được máy chủ xác minh.").first()).toBeVisible();
 }
 await expect(page.getByRole("heading",{name:"Hồ sơ và giấy tờ phương tiện"})).toBeVisible();
 for(const name of ["Đăng ký xe","Bảo hiểm trách nhiệm dân sự","Đăng kiểm","Giấy phép lái xe"]){
  await expect(page.getByText(name,{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Tải lên "+name+" · chưa sẵn sàng"})).toBeDisabled();
 }
 await expect(page.getByRole("button",{name:"Thêm phương tiện"})).toBeDisabled();
});
test("P4 responsive không tràn ngang ở 390, 768 và 1440px",async({page})=>{
 await page.goto("/");
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 }
});
