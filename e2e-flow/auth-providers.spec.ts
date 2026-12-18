import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi } from "./helpers";

/**
 * ระบบเข้าสู่ระบบ + สวิตช์เปิด/ปิดปุ่ม Google · Discord · Facebook
 *   หลังบ้าน: /admin/settings/auth_providers (components/features/admin/auth-providers-editor.tsx)
 *   หน้าร้าน: /login และ /register แสดงปุ่มตาม enabledAuthProviders() (lib/auth-providers.ts)
 * Supabase จำลองยังไม่เชื่อมผู้ให้บริการใด ปุ่มที่เปิดไว้จึงแสดงแต่กดไม่ได้ (social-auth-buttons.tsx)
 */
const path = "/admin/settings/auth_providers";
const brands = ["Google", "Discord", "Facebook"] as const;

test("แอดมินปิดปุ่ม Discord ที่หลังบ้าน แล้วหน้าเข้าสู่ระบบ/สมัครไม่แสดงปุ่มนั้น", async ({ page, browser, request }) => {
    const token = await adminToken(request);
    const before = await api<Record<string, boolean>>(request, token, "GET", path);
    await api(request, token, "PUT", path, { google: true, discord: true, facebook: true });

    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin");
        await page.goto(path);
        for (const name of brands) {
            await expect(page.getByRole("switch", { name: `เข้าสู่ระบบด้วย ${name}` })).toBeChecked();
        }
        await expect(page.getByText("ยังไม่ได้เปิดใน Supabase (ปุ่มจะกดไม่ได้)")).toHaveCount(3);

        const save = page.getByRole("button", { name: "บันทึก", exact: true });
        await expect(save).toBeDisabled();
        await page.getByText("Discord", { exact: true }).click();
        await expect(page.getByRole("switch", { name: "เข้าสู่ระบบด้วย Discord" })).not.toBeChecked();
        await save.click();
        await expect(page.getByText("บันทึกวิธีเข้าสู่ระบบแล้ว")).toBeVisible();
        expect(await api(request, token, "GET", path)).toMatchObject({ google: true, discord: false, facebook: true });

        // ลูกค้า (ยังไม่ล็อกอิน) เห็นเฉพาะปุ่มที่เปิดไว้ ฟอร์มรหัสผ่านยังใช้ได้
        const guest = await browser.newPage();
        for (const route of ["/login", "/register"]) {
            await guest.goto(route);
            await expect(guest.locator("#password")).toBeVisible();
            await expect(guest.getByRole("button", { name: "Google", exact: true })).toBeDisabled();
            await expect(guest.getByRole("button", { name: "Facebook", exact: true })).toBeDisabled();
            await expect(guest.getByRole("button", { name: "Discord", exact: true })).toHaveCount(0);
        }
        await guest.close();
    } finally {
        await api(request, token, "PUT", path, { google: true, discord: true, facebook: true, ...before });
    }
});

test("ปิดทุกช่องทาง หน้าเข้าสู่ระบบเหลือแค่ฟอร์มรหัสผ่าน", async ({ page, request }) => {
    const token = await adminToken(request);
    const before = await api<Record<string, boolean>>(request, token, "GET", path);

    try {
        await api(request, token, "PUT", path, { google: false, discord: false, facebook: false });
        for (const route of ["/login", "/register"]) {
            await page.goto(route);
            await expect(page.locator("#password")).toBeVisible();
            for (const name of brands) {
                await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
            }
            await expect(page.getByText(/^หรือ(เข้าสู่ระบบ|สมัคร)ด้วย$/)).toHaveCount(0);
        }

        // เปิดกลับ → ปุ่มกลับมาครบ
        await api(request, token, "PUT", path, { google: true, discord: true, facebook: true });
        await page.goto("/login");
        for (const name of brands) {
            await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
        }
    } finally {
        await api(request, token, "PUT", path, { google: true, discord: true, facebook: true, ...before });
    }
});

test("ค่าที่ไม่ใช่เปิด/ปิด ถูกปฏิเสธ", async ({ request }) => {
    const token = await adminToken(request);
    const res = await request.put(`http://localhost:${FLOW.api}/api/v1${path}`, {
        headers: { authorization: `Bearer ${token}` },
        data: { discord: "yes" },
    });
    expect(res.status()).toBe(400);
});
