import {test,expect} from "@playwright/test";
test("đổi điểm đi và điểm đến trên màn hình di động",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/");
 const origin=page.getByLabel("Điểm đón / lấy hàng");
 const destination=page.getByLabel("Điểm đến / trả hàng");
 await origin.fill("Hà Nội");
 await expect(origin).toHaveValue("Hà Nội");
 await destination.fill("Huế");
 await expect(destination).toHaveValue("Huế");
 await page.getByRole("button",{name:"Đổi điểm đi và điểm đến"}).click();
 await expect(origin).toHaveValue("Huế");
 await expect(destination).toHaveValue("Hà Nội");
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
