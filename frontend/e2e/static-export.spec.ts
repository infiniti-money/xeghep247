import {expect,test} from "@playwright/test";

test("Static export phục vụ route và CSS/JS assets bằng HTTP thành công",async({page,request})=>{
 const response=await page.goto("/");
 expect(response?.status()).toBe(200);
 await expect(page.getByRole("heading",{name:/Mọi hành trình/})).toBeVisible();
 const assets=await page.locator('link[rel="stylesheet"][href],script[src]').evaluateAll(nodes=>nodes.map(node=>node instanceof HTMLLinkElement?node.href:(node as HTMLScriptElement).src).filter(Boolean));
 expect(assets.length).toBeGreaterThan(0);
 const types:string[]=[];
 for(const asset of assets){
  const result=await request.get(asset);
  expect(result.status(),asset).toBe(200);
  const type=result.headers()["content-type"]??"";
  expect(type,asset).toMatch(/^(text\\/css|text\\/javascript|application\\/javascript)(;|$)/);
  const body=await result.body();
  expect(body.byteLength,asset).toBeGreaterThan(0);
  types.push(type);
 }
 expect(types.some(type=>type.startsWith("text/css"))).toBe(true);
 expect(types.some(type=>/javascript/.test(type))).toBe(true);
});
