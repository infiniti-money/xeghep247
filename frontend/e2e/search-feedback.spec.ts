import {expect,test} from "@playwright/test";
test("P4: báo lỗi tuyến trùng theo Unicode và không tràn ngang ở mobile",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/");
 await page.getByLabel("Điểm đón / lấy hàng").fill("HÀ NỘI");
 await page.getByLabel("Điểm đến / trả hàng").fill("Ha Noi");
 await page.getByLabel("Ngày đi").fill("2027-01-01");
 await page.getByRole("button",{name:/Tìm chuyến/}).click();
 await expect(page.locator("#search-error")).toContainText("Vui lòng nhập hai địa điểm khác nhau.");
 const widths=await page.locator("html").evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));expect(widths.scroll).toBeLessThanOrEqual(widths.client);
});
