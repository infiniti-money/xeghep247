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
 const dimensions=await page.locator("html").evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));
 expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
});
