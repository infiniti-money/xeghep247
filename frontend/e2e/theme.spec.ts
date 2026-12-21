import {test,expect} from "@playwright/test";
for(const theme of ["light","dark"] as const){
 test("Liquid Glass "+theme+" — điều hướng, biểu mẫu và độ rộng",async({page})=>{
  await page.emulateMedia({colorScheme:theme,reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Tìm chuyến phù hợp"})).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("color-scheme",theme);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  const search=page.getByLabel("Điểm đón / lấy hàng");
  await search.focus();await expect(search).toBeFocused();
  await expect(search).toHaveCSS("outline-style","solid");
  await page.getByRole("navigation",{name:"Điều hướng chính"}).getByRole("button",{name:"Tài khoản"}).click();
  await expect(page.getByLabel("Email")).toBeDisabled();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 });
}

test("Forced colors và reduced motion giữ điều hướng, focus và tương phản",async({page})=>{
 await page.emulateMedia({forcedColors:"active",reducedMotion:"reduce"});
 await page.goto("/");
 const service=page.getByRole("button",{name:/Xe ghép/});
 await expect(service).toHaveAttribute("aria-pressed","true");
 await service.focus();
 await expect(service).toBeFocused();
 await expect(service).toHaveCSS("outline-style","solid");
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
