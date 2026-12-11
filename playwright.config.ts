import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/** e2e รันกับ production build จริง (next build && next start) ในโหมดตัวอย่าง (ไม่ต้องมีฐานข้อมูล) */
export default defineConfig({
    testDir: "./e2e",
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 2 : 0,
    reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
    use: { baseURL: `http://localhost:${PORT}`, trace: "on-first-retry", locale: "th-TH" },
    projects: [
        { name: "mobile-chrome", use: { ...devices["Pixel 7"] } },
        { name: "mobile-safari", use: { ...devices["iPhone 14"] } },
        { name: "desktop-chrome", use: { ...devices["Desktop Chrome"] } },
    ],
    webServer: {
        command: `npm run build && npm run start -- --port ${PORT}`,
        url: `http://localhost:${PORT}`,
        timeout: 240_000,
        reuseExistingServer: !process.env.CI,
        // บังคับโหมดตัวอย่าง: ล้างค่า Supabase ที่ .env.local ใส่ไว้ (lib/env.ts isSupabaseConfigured = false)
        // e2e แบบมีฐานข้อมูลจริงอยู่ที่ playwright.flow.config.ts (npm run e2e:flow)
        env: { NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" },
    },
});
