import {defineConfig,devices} from "@playwright/test";
export default defineConfig({
 testDir:"./e2e",fullyParallel:true,forbidOnly:!!process.env.CI,retries:0,workers:2,reporter:"list",
 use:{baseURL:"http://127.0.0.1:4173",trace:"retain-on-failure"},
 projects:[{name:"desktop",use:{...devices["Desktop Chrome"],viewport:{width:1280,height:800}}},{name:"mobile",use:{...devices["Pixel 7"]}},{name:"webkit-desktop",use:{...devices["Desktop Safari"],viewport:{width:1280,height:800}}},{name:"webkit-mobile",use:{...devices["iPhone 13"]}}],
 webServer:{command:"node e2e/static-server.mjs",url:"http://127.0.0.1:4173",reuseExistingServer:false,timeout:15000}
});
