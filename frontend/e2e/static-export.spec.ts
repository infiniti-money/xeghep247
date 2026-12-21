import {expect,test} from "@playwright/test";

test("Static export phục vụ trang và mọi tài nguyên CSS/JS bằng HTTP thành công",async({page,request})=>{
 const response=await page.goto("/");
 expect(response?.status()).toBe(200);
 await expect(page.getByRole("heading",{name:/Mọi hành trình/})).toBeVisible();
 const assets=await page.locator('link[rel="stylesheet"][href],script[src]').evaluateAll(nodes=>nodes.map(node=>node instanceof HTMLLinkElement?node.href:(node as HTMLScriptElement).src).filter(Boolean));
 expect(assets.length).toBeGreaterThan(0);
 for(const asset of assets){const result=await request.get(asset);expect(result.status(),asset).toBe(200);}
});
