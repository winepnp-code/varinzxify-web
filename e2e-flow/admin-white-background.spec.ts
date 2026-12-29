import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";

import { api, loginUi, signIn } from "./helpers";

/**
 * พื้นหลังขาวล้วน เลือกแยกหน้าร้าน/หลังบ้าน (theme-editor.tsx → lib/theme.ts surfaceTheme)
 * ใช้ชุดสีมืด เพราะเป็นกรณีที่ต้องสลับโหมดด้วย ไม่งั้นตัวอักษรขาวบนพื้นขาว
 */
const WHITE = "rgb(255, 255, 255)";

test("พื้นหลังขาวเลือกแยกหน้าร้านกับหลังบ้านได้ และเมนูที่เปิดอยู่อ่านออก", async ({ page, request }) => {
    const token = await signIn(request, FLOW.adminEmail, FLOW.adminPassword);
    const before = await api<{ theme: unknown }>(request, token, "GET", "/storefront/settings");
    const body = page.locator("body");
    const heading = page.locator("main h1").first();
    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/settings/theme");
        await page.getByRole("button", { name: "กลางคืน", exact: true }).click();
        await page.getByRole("group", { name: "พื้นหลังหลังบ้าน" }).getByRole("button", { name: "ขาวล้วน" }).click();
        await page.getByRole("button", { name: "บันทึกธีม" }).click();
        await expect(page.getByText("บันทึกธีมแล้ว")).toBeVisible();

        // หลังบ้านขาว ตัวอักษรเข้ม · หน้าร้านยังมืดตามชุดสี
        await page.reload();
        await expect(body).toHaveCSS("background-color", WHITE);
        await expect(heading).not.toHaveCSS("color", WHITE);
        await expect(page.locator("html")).toHaveClass(/dark-store/);
        await page.goto("/login");
        await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");

        // สลับ: หน้าร้านขาว หลังบ้านตามชุดสี
        await page.goto("/admin/settings/theme");
        await page.getByRole("group", { name: "พื้นหลังหลังบ้าน" }).getByRole("button", { name: "ตามชุดสี" }).click();
        await page.getByRole("group", { name: "พื้นหลังหน้าร้าน" }).getByRole("button", { name: "ขาวล้วน" }).click();
        await page.getByRole("button", { name: "บันทึกธีม" }).click();
        await expect(page.getByText("บันทึกธีมแล้ว")).toBeVisible();
        await page.reload();
        await expect(body).not.toHaveCSS("background-color", WHITE);
        await page.goto("/products");
        await expect(body).toHaveCSS("background-color", WHITE);
        await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
    } finally {
        // คืนธีมเดิม ไม่กระทบเทสต์อื่นที่ใช้ฐานเดียวกัน
        await api(request, token, "PUT", "/admin/settings/theme", before.theme);
    }
});
