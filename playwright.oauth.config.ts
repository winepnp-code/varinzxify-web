import { defineConfig } from "@playwright/test";

import flow, { FLOW } from "./playwright.flow.config";

// ใช้เว็บและ API พร้อมฐานข้อมูลชั่วคราวจาก e2e:flow แยกเฉพาะ Supabase Auth ไปยังตัวจำลองในเทสต์
export const authOrigin = `http://127.0.0.1:${FLOW.api + 1}`;
if (!Array.isArray(flow.webServer)) throw new Error("ต้องเปิด API และเว็บสำหรับทดสอบ OAuth");
const [api, web] = flow.webServer;
if (!api || !web) throw new Error("ไม่พบการตั้งค่าเซิร์ฟเวอร์ e2e:flow");

export default defineConfig({
    ...flow,
    testDir: "./e2e-oauth",
    webServer: [api, { ...web, env: { ...web.env, NEXT_PUBLIC_SUPABASE_URL: authOrigin } }],
});
