import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi } from "./helpers";

/**
 * สถานะระบบ (ROADMAP §10 ระยะใกล้ ข้อ 3) — API ตรวจตัวเอง + หน้า /admin/system
 *   /health/ready = ลิงก์ที่ให้ตัวเช็ก uptime ภายนอกใช้ (ไม่ต้องล็อกอิน)
 */
test("ตรวจความพร้อม API + แอดมินเห็นหน้าสถานะระบบ", async ({ page, request }) => {
    const ready = await request.get(`http://localhost:${FLOW.api}/api/v1/health/ready`);
    expect(ready.status()).toBe(200);
    expect((await ready.json()).data.checks).toMatchObject({ database: "ok", queue: "ok" });

    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin");
    await page.goto("/admin/system");
    await expect(page.getByRole("heading", { name: "สถานะระบบ", level: 1 })).toBeVisible();
    await expect(page.getByText("ฐานข้อมูล", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "ความเร็วหน้าร้านและการกู้คืน" })).toBeVisible();
    const proxy = page.getByRole("region", { name: "VPS สำหรับ wePAY" });
    await expect(proxy).toContainText("ยังไม่เปิดใช้");
    await expect(proxy).not.toContainText("WEPAY_PROXY_URL");
    await expect(page.getByRole("link", { name: "การแจ้งเตือนในบัญชี" })).toHaveAttribute("href", "/account/notifications");
    // ฐานข้อมูลจำลอง (PGlite) = ยังไม่พร้อมเปิดขาย → ต้องเตือน
    await expect(page.getByText(/ยังใช้ฐานข้อมูลจำลองในเครื่อง/)).toBeVisible();
    await expect(page.getByText(/\/api\/v1\/health\/ready/)).toBeVisible();

    await page.goto("/terms");
    const terms = page.locator("article");
    await expect(terms).toContainText("ประกาศสำคัญ — ชื่อและโลโก้แอป");
    await expect(terms).toContainText("ไม่ใช่เจ้าของหรือผู้แทนอย่างเป็นทางการ");
    await expect(terms).not.toContainText("[ใส่");

    await page.goto("/privacy");
    const privacy = page.locator("article");
    await expect(privacy).toContainText("สิทธิของเจ้าของข้อมูล");
    await expect(privacy).not.toContainText("[ใส่");
});

test("theme presets can be filtered, customized and published", async ({ page, request }) => {
    const token = await adminToken(request);
    const path = "/admin/settings/theme";
    const saved = await api<Record<string, unknown>>(request, token, "GET", path);
    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, path);
        const filters = page.getByRole("group", { name: "กรองชุดสี" });
        const presets = page.getByRole("group", { name: "ชุดสีให้เลือก" });
        const preview = page.getByRole("region", { name: "ตัวอย่างหน้าร้าน" });
        await expect(presets.getByRole("button")).toHaveCount(39);
        await filters.getByRole("button", { name: "พาสเทล", exact: true }).click();
        await expect(presets.getByRole("button")).toHaveCount(16);
        await expect(presets.getByRole("button", { name: "ชมพูพาสเทล", exact: true })).toBeVisible();
        await presets.getByRole("button", { name: "ฟ้าน้ำแข็ง", exact: true }).click();
        await expect(preview).toHaveCSS("background-color", "rgb(240, 252, 252)");
        await expect.poll(() => api(request, token, "GET", path)).toMatchObject(saved);

        await filters.getByRole("button", { name: "เทรนด์ 2027", exact: true }).click();
        await expect(presets.getByRole("button")).toHaveCount(12);
        await presets.getByRole("button", { name: "โคบอลต์ไลม์", exact: true }).click();
        await expect(preview).toHaveCSS("background-color", "rgb(16, 24, 55)");
        await page.getByRole("button", { name: "บันทึกธีม" }).click();
        await expect
            .poll(() => api(request, token, "GET", path))
            .toMatchObject({ preset: "luminous-cobalt", mode: "dark" });
        await page.reload();
        await expect(presets.getByRole("button", { name: "โคบอลต์ไลม์", exact: true })).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        // ธีมกระจกใส: บันทึกแล้วหน้าเว็บได้ data-surface="glass" (styles/glass.css)
        await filters.getByRole("button", { name: "พาสเทล", exact: true }).click();
        await presets.getByRole("button", { name: "จิ้งจอกกลาส", exact: true }).click();
        await page.getByRole("button", { name: "บันทึกธีม" }).click();
        await expect(page.locator("html")).toHaveAttribute("data-surface", "glass");

        await page.setViewportSize({ width: 320, height: 750 });
        await page.getByRole("link", { name: "ดูตัวอย่าง", exact: true }).click();
        await expect(preview).toBeInViewport();
        await filters.getByRole("button", { name: "สว่าง", exact: true }).click();
        await expect(presets.getByRole("button")).toHaveCount(28);
        await filters.getByRole("button", { name: "มืด", exact: true }).click();
        await expect(presets.getByRole("button")).toHaveCount(11);
        await expect(page.getByRole("button", { name: "มัทฉะ", exact: true })).toHaveCount(0);
        await page.getByRole("button", { name: "ออโรรา", exact: true }).click();
        const primary = page.getByRole("textbox", { name: "สีหลัก (รหัสสี)" });
        await expect(primary).toHaveValue("#6ce3ba");
        await primary.fill("#7adac4");
        await page.getByRole("button", { name: "บันทึกธีม" }).click();
        await expect
            .poll(() => api(request, token, "GET", path))
            .toMatchObject({ preset: "custom", mode: "dark", primary: "#7adac4" });
    } finally {
        await api(request, token, "PUT", path, saved);
    }
});

test("storefront heading and body fonts preview independently and publish", async ({ page, request }) => {
    const token = await adminToken(request);
    const path = "/admin/settings/theme";
    const saved = await api<Record<string, unknown>>(request, token, "GET", path);
    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, path);
        const heading = page.getByRole("combobox", { name: "ฟอนต์หัวข้อ" });
        const body = page.getByRole("combobox", { name: "ฟอนต์ข้อความ" });
        const preview = page.getByRole("region", { name: "ตัวอย่างหน้าร้าน" });
        await expect(heading).toHaveValue("kanit");
        await expect(body).toHaveValue("prompt");
        await heading.selectOption("anuphan");
        await body.selectOption("sarabun");
        // หัวตัวอย่างแสดงชื่อร้านจริงผ่านโลโก้แอนิเมชัน (ui/animated-logo.tsx) ไม่ใช่คำว่า "ร้านของคุณ" แล้ว → ตรวจจากช่องชื่อร้านของโลโก้
        await expect(preview.locator(".vz-alogo-word")).toHaveCSS("font-family", /^"Anuphan Variable"/);
        await expect(preview.getByText("สั่งซื้อเลย", { exact: true })).toHaveCSS("font-family", /^Sarabun/);
        expect(await page.evaluate(async () => {
            const samples = await Promise.all([
                document.fonts.load('600 18px "Anuphan Variable"', "ร้านของคุณ"),
                document.fonts.load('400 14px "Sarabun"', "สั่งซื้อเลย"),
            ]);
            return samples.every((faces) => faces.some((face) => face.status === "loaded"));
        })).toBe(true);
        expect(await api(request, token, "GET", path)).toMatchObject(saved);

        await page.getByRole("button", { name: "ฟ้าน้ำแข็ง", exact: true }).click();
        await expect(heading).toHaveValue("anuphan");
        await expect(body).toHaveValue("sarabun");
        await page.getByRole("button", { name: "บันทึกธีม" }).click();
        await expect.poll(() => api(request, token, "GET", path)).toMatchObject({
            preset: "aqua-frost",
            heading_font: "anuphan",
            body_font: "sarabun",
        });
        await page.goto("/");
        await expect(page.locator("body")).toHaveCSS("font-family", /^Sarabun/);
        await expect(page.locator("main h1").first()).toHaveCSS("font-family", /^"Anuphan Variable"/);
    } finally {
        await api(request, token, "PUT", path, saved);
    }
});
