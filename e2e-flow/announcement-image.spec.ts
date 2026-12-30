import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi } from "./helpers";

// ป๊อปอัปประกาศแบบรูป: แอดมินอัปโหลดรูปใหญ่ที่ /admin/r/announcements → ระบบย่อ → ลูกค้าเห็นรูปตอนเข้าเว็บ
const SHOT = process.env.POPUP_SHOT_DIR; // ตั้งไว้ = เก็บภาพหน้าจอ
type Row = { id: string; message: string; image_path: string | null };

test("แอดมินใส่รูปป๊อปอัป → รูปถูกย่อ ลูกค้าเห็นรูปทั้งคอมและมือถือ ซ่อนได้", async ({ page, browser, request }) => {
    const message = "โปรปีใหม่ ลดทั้งร้าน";
    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/r/announcements/new");
        await expect(page.getByText("1080×1350px (แนวตั้ง 4:5)")).toBeVisible();

        // โปสเตอร์ PNG 2160×2700 (ใหญ่กว่าที่แนะนำ 2 เท่า) วาดในเบราว์เซอร์
        const png = await page.evaluate(() => {
            const c = document.createElement("canvas");
            c.width = 2160;
            c.height = 2700;
            const x = c.getContext("2d")!;
            const g = x.createLinearGradient(0, 0, 2160, 2700);
            g.addColorStop(0, "#4f46e5");
            g.addColorStop(1, "#f472b6");
            x.fillStyle = g;
            x.fillRect(0, 0, 2160, 2700);
            for (let i = 0; i < 900; i++) {
                x.fillStyle = `hsl(${(i * 47) % 360} 90% 75% / .5)`;
                x.beginPath();
                x.arc((i * 733) % 2160, (i * 1291) % 2700, 6 + (i % 34), 0, 7);
                x.fill();
            }
            x.fillStyle = "#fff";
            x.textAlign = "center";
            x.font = "700 250px Kanit, sans-serif";
            x.fillText("NEW YEAR SALE", 1080, 1150, 1900);
            x.font = "700 480px Kanit, sans-serif";
            x.fillText("50%", 1080, 1650);
            x.font = "500 90px Kanit, sans-serif";
            x.fillText("โปรปีใหม่ ลดทั้งร้าน ถึง 5 ม.ค. นี้", 1080, 1900);
            return c.toDataURL("image/png").split(",")[1]!;
        });
        await page.getByLabel("ข้อความ").fill(message);
        await page.getByLabel("ลิงก์").fill("/promotions");
        await page
            .locator('input[type="file"]')
            .setInputFiles({ name: "poster.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
        const info = page.getByText(/1080×1350px · .* → .*ประหยัด/);
        await expect(info).toBeVisible();
        console.log("[ย่อรูป]", await info.textContent());
        if (SHOT) await page.screenshot({ path: `${SHOT}/admin.png`, fullPage: true });
        await page.getByRole("button", { name: "บันทึก", exact: true }).click();
        await expect(page).toHaveURL(/\/admin\/r\/announcements$/);

        for (const [name, viewport] of [
            ["desktop", { width: 1366, height: 768 }],
            ["mobile", { width: 390, height: 844 }],
            ["landscape", { width: 740, height: 360 }],
        ] as const) {
            const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, locale: "th-TH" });
            const guest = await ctx.newPage();
            await guest.goto(`http://localhost:${FLOW.web}/`);
            const dialog = guest.getByRole("dialog", { name: "ประกาศจากร้าน" });
            const image = dialog.getByRole("img", { name: message });
            await expect(image).toBeVisible();
            await guest.waitForTimeout(600); // รอแอนิเมชันเปิด
            if (SHOT) await guest.screenshot({ path: `${SHOT}/${name}.png` });
            // เห็นรูปทั้งใบ ไม่บี้ และปุ่มอยู่ในจอ
            const box = (await image.boundingBox())!;
            if (name !== "landscape") expect(box.width / box.height).toBeCloseTo(0.8, 1);
            await expect(dialog.getByRole("button", { name: "ไม่แสดงอีกวันนี้" })).toBeInViewport({ ratio: 1 });
            await expect(dialog.getByRole("link", { name: "ดูรายละเอียด" })).toBeInViewport({ ratio: 1 });
            await expect(dialog.getByRole("link", { name: message })).toHaveAttribute("href", "/promotions");
            await dialog.getByRole("button", { name: "ไม่แสดงอีกวันนี้" }).click();
            await expect(dialog).toHaveCount(0);
            // แท็บใหม่ในวันเดียวกัน = ไม่เด้งซ้ำ
            const again = await ctx.newPage();
            await again.goto(`http://localhost:${FLOW.web}/`);
            await again.waitForTimeout(2000);
            await expect(again.getByRole("dialog")).toHaveCount(0);
            await ctx.close();
        }
    } finally {
        // ฐานข้อมูลใช้ร่วมกับเทสต์อื่น → ปิดประกาศนี้
        const token = await adminToken(request);
        const rows = await api<Row[]>(request, token, "GET", "/admin/r/announcements");
        for (const r of rows.filter((x) => x.message === message))
            await api(request, token, "PATCH", `/admin/r/announcements/${r.id}`, {
                message,
                image_path: r.image_path,
                active: false,
            });
    }
});
