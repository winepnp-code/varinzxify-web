import { defineConfig, devices } from "@playwright/test";

// ตรวจหน้าร้านที่เก็บไว้ใกล้ลูกค้า (lib/guest-page.ts) ว่าข้อมูลลูกค้าไม่หลุดข้ามคน · npm run e2e:guest
const PORT = 3102;
// พอร์ตเดียวกับ API_PORT ใน e2e-guest/fake-api.ts
const api = "http://127.0.0.1:3202";

export default defineConfig({
    testDir: "./e2e-guest",
    workers: 1,
    forbidOnly: Boolean(process.env.CI),
    reporter: process.env.CI ? "github" : "list",
    globalSetup: "./e2e-guest/fake-api.ts",
    use: { ...devices["Pixel 7"], baseURL: `http://localhost:${PORT}`, locale: "th-TH" },
    webServer: {
        command: `npm run build && npm run start -- --port ${PORT}`,
        // หน้าเปล่าที่ไม่เรียก API: API จำลองเปิดทีหลังเว็บ
        url: `http://localhost:${PORT}/manifest.webmanifest`,
        timeout: 240_000,
        reuseExistingServer: false,
        env: {
            NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
            API_URL: api,
            NEXT_PUBLIC_API_URL: api,
            NEXT_PUBLIC_SUPABASE_URL: api,
            NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "e2e-key",
            INTERNAL_API_KEY: "e2e-internal-key",
        },
    },
});
