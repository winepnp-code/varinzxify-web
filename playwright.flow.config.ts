import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdtempSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { defineConfig, devices } from "@playwright/test";

/**
 * e2e ครบวงจร (npm run e2e:flow) ใช้ระบบสั่งซื้อและส่งมอบเดียวกับร้าน
 *   เปิด API (varinzxify-api) + หน้าเว็บ เป็น production build บนพอร์ตแยก 3201 / 3200
 *   ใช้ Supabase จำลอง (PGlite) ในโฟลเดอร์ชั่วคราวใหม่ทุกครั้ง แยกจากฐานข้อมูลของ npm run dev (3000/3001)
 *   เทสต์อยู่ใน e2e-flow/ · ตัวช่วยเรียก API ตรง (สร้างสินค้า/สต๊อก) อยู่ใน e2e-flow/helpers.ts
 * หมายเหตุ: คำสั่งนี้ build หน้าเว็บใหม่ด้วยพอร์ต 3201 → ก่อน deploy ให้รัน npm run build ปกติอีกครั้ง
 */
export const FLOW = {
    web: Number(process.env.VARINZXIFY_TEMPLATE_QA_WEB ?? 3200),
    api: Number(process.env.VARINZXIFY_TEMPLATE_QA_API ?? 3201),
    adminEmail: "admin@e2e.local",
    adminPassword: "e2e-admin-pass-1234",
};
const apiUrl = `http://localhost:${FLOW.api}`;
// คีย์ที่เซิร์ฟเวอร์หน้าร้านใช้คุยกับ API (X-Internal-Key) ต้องตรงกันทั้ง 2 ฝั่ง · หน้าเว็บไม่ยอมเปิดถ้าไม่มี (src/instrumentation.ts)
const internalKey = "e2e-internal-key-0123456789abcdef";
const webUrl = `http://localhost:${FLOW.web}`;
// บัญชีทดสอบของ Supabase จำลองไม่รองรับ 2FA ใช้ API โหมดพัฒนาในเครื่องเมื่อทดสอบหลังบ้าน
const devApi = process.env.VARINZXIFY_TEMPLATE_QA_DEV_API === "1";
//localhost:${FLOW.web}`;
// ชุดทดสอบ Turnstile จำลองสคริปต์ในเบราว์เซอร์ แยกจากชุดหลักและคีย์จริง
const testTurnstile = process.env.VARINZXIFY_TEST_TURNSTILE === "1";
const dataDir = process.env.VARINZXIFY_FLOW_DATA_DIR ??= mkdtempSync(join(tmpdir(), "varinzxify-e2e-db-"));

export default defineConfig({
    testDir: "./e2e-flow",
    ...(testTurnstile ? { testMatch: "**/turnstile.spec.ts" } : { testIgnore: "**/turnstile.spec.ts" }),
    // ทุกเทสต์ใช้ฐานข้อมูลเดียวกัน → รันทีละไฟล์ให้ผลคงที่
    workers: 1,
    timeout: 90_000,
    expect: { timeout: 15_000 },
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL: webUrl,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        locale: "th-TH",
        ...devices["Desktop Chrome"],
    },
    webServer: [
        {
            // API + Supabase จำลอง ใช้ฐานใหม่แยกตามรอบทดสอบ
            cwd: "../varinzxify-api",
            command: devApi
                ? `node ../node_modules/next/dist/bin/next dev --hostname localhost --port ${FLOW.api}`
                : `node ../node_modules/next/dist/bin/next build && node ../node_modules/next/dist/bin/next start --hostname localhost --port ${FLOW.api}`,
            url: `${apiUrl}/api/v1/health`,
            timeout: 300_000,
            reuseExistingServer: false,
            env: {
                // ใช้ Supabase จำลองแม้เป็น production build (database/supabase-admin.ts isLocalSupabase)
                LOCAL_SUPABASE: "true",
                // เทสต์กดลิงก์ยืนยัน/รีเซ็ตจากคำตอบ API แทนการเปิดอีเมล (users/auth-email.ts) — ห้ามตั้งบนเว็บจริง
                AUTH_DEV_LINKS: "true",
                LOCAL_DATA_DIR: dataDir,
                LOCAL_ADMIN_EMAIL: FLOW.adminEmail,
                LOCAL_ADMIN_PASSWORD: FLOW.adminPassword,
                STAFF_REQUIRE_MFA: "false",
                SUPABASE_URL: "",
                NEXT_PUBLIC_SUPABASE_URL: "",
                SUPABASE_SERVICE_ROLE_KEY: "",
                TURNSTILE_SECRET_KEY: "",
                SITE_URL: webUrl,
                API_URL: apiUrl,
                SLIP_PROVIDER: "none",
                // เปิดเติมเงินด้วยสลิปในเทสต์ (ค่าเริ่มต้นของร้าน = QR อย่างเดียว) ใช้ใน e2e-flow/admin-members.spec.ts
                WALLET_TOPUP_QR_ONLY: "false",
                REDIS_URL: "",
                TELEGRAM_BOT_TOKEN: "",
                RESEND_API_KEY: "",
                SMTP_HOST: "",
                SMTP_USER: "",
                SMTP_PASS: "",
                OMISE_SECRET_KEY: "",
                LINE_RECIPIENT_VERIFY_URL: "",
                LINE_RECIPIENT_VERIFY_TOKEN: "",
                // wePAY ปลอม: ใส่ของ wePAY ลงตะกร้าได้เมื่อเทสต์เปิดขาย (checkout-wepay.spec.ts) แต่ต่อออกข้างนอกไม่ได้
                WEPAY_API_URL: "http://127.0.0.1:1",
                WEPAY_USERNAME: "e2e-shop",
                WEPAY_PASSWORD: "e2e-pass",
                WEPAY_CALLBACK_SECRET: "e2e-callback-secret-0123456789",
                WEPAY_PROXY_URL: "",
                DISCORD_GIFT_ENABLED: "false",
                DISCORD_GIFT_API_KEY: "",
                DISCORD_GIFT_WEBHOOK_SECRET: "",
                INVENTORY_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
                INTERNAL_API_KEY: internalKey,
                // FluxGate (QR พร้อมเพย์) ชี้ไปธนาคารจำลองที่เทสต์เปิดเอง (e2e-flow/pair-deals.spec.ts) ไม่ออกไปของจริง
                NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import ${pathToFileURL(join(import.meta.dirname, "e2e-flow/fake-bank.mjs"))}`.trim(),
            },
        },
        {
            // หน้าเว็บ: ค่า NEXT_PUBLIC_* ฝังตอน build จึงต้อง build ใหม่ให้ชี้ไปที่ API พอร์ต 3201
            command: `node ../node_modules/next/dist/bin/next build && node ../node_modules/next/dist/bin/next start --hostname localhost --port ${FLOW.web}`,
            url: webUrl,
            timeout: 300_000,
            reuseExistingServer: false,
            env: {
                NEXT_PUBLIC_SITE_URL: webUrl,
                NEXT_PUBLIC_API_URL: apiUrl,
                API_URL: apiUrl,
                NEXT_PUBLIC_SUPABASE_URL: `${apiUrl}/local-supabase`,
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-anon",
                NEXT_PUBLIC_TURNSTILE_SITE_KEY: testTurnstile ? "mock-sitekey" : "",
                STAFF_REQUIRE_MFA: "false",
                REDIS_URL: "",
                NEXT_PUBLIC_OMISE_PUBLIC_KEY: "",
                INTERNAL_API_KEY: internalKey,
            },
        },
    ],
});
