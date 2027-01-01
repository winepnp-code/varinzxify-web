import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";

import { loginUi } from "./helpers";

/** เมนูหลังบ้าน (admin-menu.ts + admin-navigation.tsx): หมวดใหญ่พับ/กางได้ และหน้าที่เปิดอยู่ถูกไฮไลต์ในหมวดของมัน */
test("เมนูหลังบ้านบนมือถือ เห็นหมวดครบ กดกางแล้วไปหน้าธีมได้", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/orders");
    const openMenu = () => page.getByRole("button", { name: "เปิดเมนูหลังบ้าน" }).click();
    const menu = page.getByRole("dialog", { name: "เมนูหลังบ้าน" });

    await openMenu();
    for (const name of ["ภาพรวม", "ออเดอร์", "การเงิน", "สินค้า", "บริการเฉพาะ", "ลูกค้า", "ส่งเสริมการขาย", "หน้าร้าน", "ตั้งค่าระบบ"])
        await expect(menu.getByRole("button", { name: new RegExp(`^${name}`) })).toBeVisible();
    // หมวดของหน้าที่เปิดอยู่กางเอง
    await expect(menu.locator('[aria-current="page"]')).toHaveText(/คำสั่งซื้อและการส่งมอบ/);

    const store = menu.getByRole("button", { name: /^หน้าร้าน/ });
    await expect(store).toHaveAttribute("aria-expanded", "false");
    await store.click();
    // เรื่องตกแต่งมีเมนูเดียว อยู่ในหน้าร้าน ไม่ซ้ำในตั้งค่าระบบ
    await menu.getByRole("button", { name: /^ตั้งค่าระบบ/ }).click();
    await expect(menu.getByRole("link", { name: /ตกแต่ง|เอฟเฟกต์|ธีม|เพลง/ })).toHaveCount(1);
    await menu.getByRole("link", { name: "ตกแต่งร้าน (สี เอฟเฟกต์ เพลง)" }).click();
    await expect(page).toHaveURL(/\/admin\/settings\/theme$/);
    await expect(menu).toBeHidden();

    await openMenu();
    await expect(menu.locator('[aria-current="page"]')).toHaveText("ตกแต่งร้าน (สี เอฟเฟกต์ เพลง)");

    // ปุ่มกลับหน้าบ้านติดล่างสุดของจอ ไม่ต้องเลื่อนหา กดแล้วไปหน้าร้าน
    const back = menu.getByRole("link", { name: "กลับหน้าบ้าน" });
    await expect(back).toBeInViewport({ ratio: 1 });
    await back.click();
    await expect(page).not.toHaveURL(/\/admin/);
    await expect(menu).toBeHidden();
});

/** เรื่องเดียวกันอยู่แถบแท็บเดียวกัน (section-tabs.tsx) · หน้ารวมลิงก์เดิมยังพาไปถูกที่ */
test("หน้าแรกและแบนเนอร์สลับได้จากแถบเดียว ไม่ต้องย้อนหาหน้าอื่น", async ({ page }) => {
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/settings/home_design");
    const tabs = page.getByRole("navigation", { name: "หน้าแรกและแบนเนอร์" });
    for (const [name, url] of [
        ["รูปแบนเนอร์และลิงก์", /\/admin\/r\/banners$/],
        ["แบบแบนเนอร์และข้อความ", /\/admin\/settings\/home_text$/],
        ["ลำดับส่วนต่าง ๆ", /\/admin\/sections$/],
        ["การแสดงสินค้า", /\/admin\/settings\/product_display$/],
        ["รูปแบบหน้าแรก", /\/admin\/settings\/home_design$/],
    ] as const) {
        await tabs.getByRole("link", { name }).click();
        await expect(page).toHaveURL(url);
        await expect(tabs.locator('[aria-current="page"]')).toHaveText(name);
    }
    await page.goto("/admin/content");
    await expect(page).toHaveURL(/\/admin\/r\/faqs$/);
    // ค่าตั้งแอปพรีเมียมอยู่ในแถบของแอปพรีเมียม
    await page.goto("/admin/settings/premium");
    const premium = page.getByRole("navigation", { name: "แอปพรีเมียม" });
    await expect(premium.locator('[aria-current="page"]')).toHaveText("จ่ายตรง QR/บัตร");
    await premium.getByRole("link", { name: "สินค้าและราคา" }).click();
    await expect(page).toHaveURL(/\/admin\/products\/apps$/);
});
