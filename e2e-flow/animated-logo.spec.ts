import { expect, type Page, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, hideAnnouncement, loginUi } from "./helpers";

/**
 * โลโก้หัวเว็บแบบมีแอนิเมชัน (components/ui/animated-logo.tsx · ค่าตั้ง theme.logo_anim)
 * ตรวจ: เล่นเองตอนเข้าเว็บ · หัวเว็บไม่ขยับ · วนซ้ำ · ชี้แล้วเล่นใหม่ · คลิกกลับหน้าแรก · ลดการเคลื่อนไหว · ปิดได้ · หน้าธีมหลังบ้านมีตัวอย่างสด
 * ตั้ง LOGO_SHOTS=<โฟลเดอร์> เพื่อเก็บภาพทีละช่วงของทุกแบบ × ทุกขนาดจอ × สว่าง/มืด ไว้ให้เจ้าของดู
 */
const THEME = "/admin/settings/theme";
const logoLink = (page: Page) => page.locator("header a[href='/']").filter({ has: page.locator(".vz-alogo") }).first();
const box = async (page: Page, selector: string) =>
    page.locator(selector).first().evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(",");
    });

test("animated header logo plays, loops, replays on hover and keeps the header still", async ({ page, request }) => {
    const token = await adminToken(request);
    const original = await api<Record<string, unknown>>(request, token, "GET", THEME);
    const setAnim = (logo_anim: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
        api(request, token, "PUT", THEME, { ...original, ...extra, logo_anim });
    try {
        // เร็วสุด + ค้าง 1 วิ → 1 รอบ ≈ 0.7 + 1 + 0.35 + 0.35 วิ
        await setAnim({ enabled: true, style: "mask", loop: true, speed: 2, hold: 1, hover: true });
        await hideAnnouncement(page, request, token); // ป้ายประกาศเด้งบังหน้า → ซ่อนก่อน
        await page.goto("/");
        const logo = page.locator(".vz-alogo").first();
        await expect(logo).toHaveAttribute("data-play", "");
        await expect(logo).toHaveAttribute("data-loop", "");
        await expect(logo.locator(".vz-alogo-mark")).toHaveCount(0); // ฐานทดสอบไม่มีโลโก้ร้าน → แสดงแค่ชื่อ ไม่มีรูปแทน
        await expect(logo.locator(".vz-alogo-word")).toHaveCount(1);

        // หัวเว็บไม่ขยับระหว่างเล่น (ลิงก์โลโก้ + ตัวหัวเว็บ)
        const before = [await box(page, "header"), await box(page, "header a[href='/']")];
        for (const wait of [150, 400, 900, 1700]) {
            await page.waitForTimeout(wait);
            expect([await box(page, "header"), await box(page, "header a[href='/']")]).toEqual(before);
        }

        // วนซ้ำ: ครบรอบแล้วเลเยอร์ถูกสร้างใหม่ (แอนิเมชันเริ่มต้นใหม่)
        await page.locator(".vz-alogo-inner").first().evaluate((el) => el.setAttribute("data-old", ""));
        await expect(page.locator(".vz-alogo-inner[data-old]")).toHaveCount(0, { timeout: 5000 });

        // ชี้เมาส์ → เล่นใหม่ทันที (หลังเผยเสร็จ)
        await page.waitForTimeout(900);
        await page.locator(".vz-alogo-inner").first().evaluate((el) => el.setAttribute("data-old", ""));
        await logoLink(page).hover();
        await expect(page.locator(".vz-alogo-inner[data-old]")).toHaveCount(0, { timeout: 1000 });

        // คลิกโลโก้จากหน้าอื่น → กลับหน้าแรก
        await page.goto("/products");
        await logoLink(page).click();
        await expect(page).toHaveURL(new URL("/", page.url()).href);

        // 02 ทีละตัว: ตัวอักษรแยก span + ชื่อเต็มสำหรับโปรแกรมอ่านจอ
        await setAnim({ enabled: true, style: "letters", loop: false, speed: 1, hold: 2.5, hover: true });
        await page.goto("/");
        const name = (await page.locator(".vz-alogo-word .sr-only").first().textContent()) ?? "";
        expect(name.length).toBeGreaterThan(0);
        expect(await page.locator(".vz-alogo-ch").count()).toBeGreaterThan(0);
        await expect(page.locator(".vz-alogo").first()).not.toHaveAttribute("data-loop", "");

        // ลดการเคลื่อนไหว → นิ่งทันที
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.reload();
        await expect(page.locator(".vz-alogo").first()).not.toHaveAttribute("data-play", "");
        expect(await page.locator(".vz-alogo-word").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
        await page.emulateMedia({ reducedMotion: "no-preference" });

        // ปิดแอนิเมชัน → โลโก้นิ่งแบบเดิม
        await setAnim({ enabled: false, style: "mask", loop: true, speed: 1, hold: 2.5, hover: true });
        await page.goto("/");
        await expect(page.locator(".vz-alogo").first()).not.toHaveAttribute("data-play", "");
        await expect(page.locator(".vz-alogo-word").first()).toBeVisible();
    } finally {
        await api(request, token, "PUT", THEME, original);
    }
});

test("theme admin shows live logo animation preview and saves it", async ({ page, request }) => {
    const token = await adminToken(request);
    const original = await api<Record<string, unknown>>(request, token, "GET", THEME);
    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, THEME);
        await expect(page.getByRole("heading", { name: "แอนิเมชันโลโก้" })).toBeVisible();
        const preview = page.locator("#theme-preview .vz-alogo");
        await page.getByRole("button", { name: "03 · Light Sweep" }).click();
        await expect(preview).toHaveAttribute("data-style", "sweep");
        await page.getByRole("button", { name: "เล่นครั้งเดียว" }).click();
        await expect(preview).not.toHaveAttribute("data-loop", "");
        await page.getByRole("button", { name: "บันทึกธีม" }).click();
        await expect.poll(async () => (await api<{ logo_anim?: { style: string; loop: boolean } }>(request, token, "GET", THEME)).logo_anim)
            .toMatchObject({ style: "sweep", loop: false });
        await page.goto("/");
        await expect(page.locator("header .vz-alogo").first()).toHaveAttribute("data-style", "sweep");
    } finally {
        await api(request, token, "PUT", THEME, original);
    }
});

// ภาพตัวอย่างให้เจ้าของดู (รันเฉพาะเมื่อตั้ง LOGO_SHOTS)
test("logo animation filmstrip screenshots", async ({ browser, request }) => {
    const dir = process.env.LOGO_SHOTS;
    test.skip(!dir, "ตั้ง LOGO_SHOTS=<โฟลเดอร์> เพื่อเก็บภาพ");
    test.setTimeout(240_000);
    const token = await adminToken(request);
    const original = await api<Record<string, unknown>>(request, token, "GET", THEME);
    const sizes = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, mobile: { width: 390, height: 844 } };
    try {
        for (const mode of ["light", "dark"] as const) {
            const colors = mode === "dark" ? { mode, background: "#0f0d17" } : { mode, background: "#fffbfc" };
            for (const style of ["mask", "letters", "sweep"] as const) {
                await api(request, token, "PUT", THEME, {
                    ...original,
                    ...colors,
                    logo_anim: { enabled: true, style, loop: true, speed: 1, hold: 2.5, hover: true },
                });
                for (const [size, viewport] of Object.entries(sizes)) {
                    const ctx = await browser.newContext({ viewport, locale: "th-TH" });
                    const page = await ctx.newPage();
                    await hideAnnouncement(page, request, token);
                    await page.goto("/", { waitUntil: "load" });
                    const link = await logoLink(page).boundingBox();
                    if (!link) throw new Error("ไม่เจอโลโก้บนหัวเว็บ");
                    const clip = { x: Math.max(0, link.x - 12), y: Math.max(0, link.y - 10), width: link.width + 24, height: link.height + 20 };
                    // หยุดแอนิเมชันไว้ที่เวลาแน่นอน (นับจากเริ่มรอบ) แล้วถ่าย → ภาพตรงจังหวะทุกครั้ง
                    // 1 รอบที่ speed 1 / hold 2.5: เผย 0–1.4 วิ · ค้าง 1.4–3.9 (แสงวิ่ง 1.4–3.15) · ซ่อน 3.9–4.6
                    for (const at of [150, 500, 900, 1400, 2000, 2400, 4200]) {
                        await page.evaluate((t) => {
                            for (const a of document.getAnimations()) {
                                const el = (a.effect as KeyframeEffect | null)?.target;
                                if (!el?.closest?.(".vz-alogo")) continue;
                                a.pause();
                                a.currentTime = t;
                            }
                        }, at);
                        await page.screenshot({ path: `${dir}/${mode}-${style}-${size}-${String(at).padStart(4, "0")}ms.png`, clip });
                    }
                    await ctx.close();
                }
            }
        }
    } finally {
        await api(request, token, "PUT", THEME, original);
    }
});
