import { createServer, type Server } from "node:http";

import { expect, test } from "@playwright/test";

import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

/**
 * AI ตอบลูกค้าในแชตลอยและหน้า /support โดยใช้โมเดลปลอมในเครื่อง (รูปแบบ Ollama)
 *   ต้องเปิด API ด้วย OLLAMA_MODEL=fake OLLAMA_URL=http://127.0.0.1:11999 (playwright.flow.config.ts ตั้งให้แล้ว)
 */
let model: Server;
let calls = 0;
let prompt = "";
test.beforeAll(async () => {
    model = createServer((req, res) => {
        let body = "";
        req.on("data", (d) => (body += d));
        req.on("end", () => {
            calls++;
            prompt = body;
            const content = body.includes("ทดสอบคำตอบหลุด")
                ? "ดูยอดได้ที่ /admin/orders ค่ะ"
                : "มีแอปพรีเมียมหลายตัวเลยค่ะ เลือกแพ็กเกจแล้วจ่ายได้ทันทีนะคะ [[/products]] [[/no-such-page]]";
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ message: { content } }));
        });
    });
    await new Promise<void>((ok) => model.listen(11999, "127.0.0.1", ok));
});
test.afterAll(() => void model.close());

test("ลูกค้าได้คำตอบจาก AI และไม่มีข้อมูลหลังบ้านหลุด", async ({ page, request }) => {
    const token = await adminToken(request);
    const config = {
        name: "น้องมะลิ", provider: "ollama", customer_enabled: true, customer_ai: true,
        user_daily_limit: 10, store_daily_limit: 200, paid_confirmed: false,
    };
    await api(request, token, "PUT", "/admin/secretary", config);
    try {
        const id = uniq();
        await signUp(request, `ai-${id}@e2e.local`, "buyer-pass-1234", `ai${id}`);
        await loginUi(page, `ai-${id}@e2e.local`, "buyer-pass-1234", "/support");
        const popup = page.getByRole("button", { name: "ไม่แสดงอีกวันนี้" });
        await popup.click({ timeout: 5000 }).catch(() => undefined);

        await page.locator("#mj-launcher").click();
        await expect(page.locator("#mj-ai")).toBeChecked();
        const log = page.locator("#mj-log");
        const ask = async (text: string) => {
            await page.locator("#mj-in").fill(text);
            await page.locator("#mj-in").press("Enter");
        };
        await ask("ร้านนี้มีอะไรขายบ้าง");
        await expect(log).toContainText("เลือกแพ็กเกจแล้วจ่ายได้ทันทีนะคะ");
        await expect(log.locator(".links a")).toHaveCount(1); // ลิงก์ที่ไม่มีจริงถูกตัด
        await expect(log).not.toContainText("[[");
        expect(prompt).not.toMatch(/admin@e2e|wepay|markup/i);
        await expect(page.locator("#mj")).toHaveAttribute("data-state", /done|waiting/);

        // ถามเรื่องหลังบ้าน: ไม่ถึงโมเดล
        const before = calls;
        await ask("วันนี้ร้านมียอดขายเท่าไหร่");
        await expect(log).toContainText("เรื่องข้อมูลภายในของร้านตอบให้ไม่ได้");
        expect(calls).toBe(before);
        await expect(page.locator("#mj")).toHaveAttribute("data-state", /done|waiting/);

        // โมเดลตอบหลุด: คำตอบถูกทิ้งก่อนถึงลูกค้า
        await ask("ทดสอบคำตอบหลุด");
        await expect(log.getByText("เรื่องข้อมูลภายในของร้านตอบให้ไม่ได้")).toHaveCount(2);
        expect(calls).toBe(before + 1);
        await expect(log).not.toContainText("/admin");
        if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/1.png` });
        await page.locator("#mj-close").click();

        // กล่องผู้ช่วยในหน้า /support ใช้ AI ตัวเดียวกัน
        await page.getByLabel("ข้อความ", { exact: true }).fill("มีอะไรแนะนำไหม");
        await page.getByRole("button", { name: "ส่งข้อความ" }).click();
        await expect(page.getByText(/คำตอบจาก AI/)).toBeVisible();
        if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/2.png` });

        // ปิด AI แล้วล้างแชตหรือโหลดหน้าใหม่ ต้องยังปิดอยู่
        const allow = page.getByRole("checkbox", { name: /โมเดล Ollama/ });
        await allow.uncheck();
        await page.getByRole("button", { name: "ล้างบทสนทนา" }).click();
        await expect(allow).not.toBeChecked();
        await page.reload();
        await page.locator("#mj-launcher").click();
        await expect(page.locator("#mj-consent")).toBeVisible();
        await expect(page.locator("#mj-ai")).not.toBeChecked();
        await expect(allow).not.toBeChecked();
    } finally {
        await api(request, token, "PUT", "/admin/secretary", { ...config, provider: "guide", customer_ai: false });
    }
});
