import {test,expect} from "@playwright/test";
test.beforeEach(async({page})=>{await page.goto("/");await expect(page.getByRole("heading",{name:"Tìm chuyến phù hợp"})).toBeVisible();});
test("ba dịch vụ, trạng thái thiếu API và không giao dịch giả",async({page})=>{
 await page.getByRole("button",{name:/Gửi hàng/}).click();
 await expect(page.getByLabel("Thể tích (m³)")).toBeVisible();
 await page.getByLabel("Điểm đón / lấy hàng").fill("Hà Nội");
 await page.getByLabel("Điểm đến / trả hàng").fill("Huế");
 await page.getByLabel("Ngày đi",{exact:true}).fill("2099-01-01");
 await page.getByRole("button",{name:/Tìm chuyến/}).click();
 await expect(page.getByText("Chưa cấu hình API tìm chuyến.",{exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Kết quả tìm chuyến"})).toHaveCount(0);
 await page.getByRole("button",{name:/Ghế du lịch/}).click();
 await page.getByLabel("Hành trình").selectOption("round");
 await expect(page.getByLabel("Ngày về")).toBeVisible();
});
test("kiểm tra bản nháp du lịch và không đăng chuyến",async({page})=>{
 await page.getByRole("navigation",{name:"Điều hướng chính"}).getByRole("button",{name:"Đăng chuyến"}).click();
 await page.getByLabel("Dịch vụ",{exact:true}).selectOption("tourism");
 await page.getByLabel("Địa danh đi").fill("Hà Nội");
 await page.getByLabel("Địa danh đến").fill("Huế");
 await page.getByLabel("Ngày giờ đi").fill("2099-01-01T07:00");
 await page.getByLabel("Ngày giờ đến").fill("2099-01-01T18:00");
 await page.getByLabel("Số ghế").fill("4");
 await page.getByLabel("Hành trình").selectOption("round");
 await page.getByLabel("Ngày giờ chiều về").fill("2099-01-02T08:00");
 await page.getByRole("button",{name:"Kiểm tra bản nháp"}).click();
 await expect(page.getByText(/Cấu trúc bản nháp hợp lệ/)).toBeVisible();
 await expect(page.locator("main").getByRole("button",{name:"Đăng chuyến",exact:true})).toBeDisabled();
 await page.getByRole("button",{name:"Xóa bản nháp"}).click();
 await expect(page.getByLabel("Địa danh đi")).toHaveValue("");
});
test("tài khoản mặc định khóa, không thu thập mật khẩu",async({page})=>{
 await page.getByRole("navigation").getByRole("button",{name:"Tài khoản"}).click();
 await expect(page.getByLabel("Email")).toBeDisabled();
 await expect(page.getByLabel("Mật khẩu")).toBeDisabled();
 await page.getByRole("button",{name:"Đăng ký",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Đăng ký tài khoản"})).toBeVisible();
 await expect(page.getByLabel("Mật khẩu")).toBeDisabled();
});
test("responsive và điều hướng bàn phím",async({page})=>{
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 const nav=page.getByRole("navigation");
 await nav.getByRole("button",{name:"Chuyến của tôi"}).focus();
 await page.keyboard.press("Enter");
 await expect(page.getByRole("heading",{name:"Chuyến của tôi"})).toBeVisible();
 await expect(nav.getByRole("button",{name:"Chuyến của tôi"})).toHaveAttribute("aria-current","page");
});
