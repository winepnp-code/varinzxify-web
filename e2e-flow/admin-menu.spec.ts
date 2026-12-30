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
    for (const name of ["ภาพรวม", "ออเดอร์", "การเงิน", "สินค้า", "บริการเฉพาะ", "ลูกค้า", "ส่งเสริมการขาย", "หน้าร้าน", "ระบบ"])
        await expect(menu.getByRole("button", { name: new RegExp(`^${name}`) })).toBeVisible();
    // หมวดของหน้าที่เปิดอยู่กางเอง
    await expect(menu.locator('[aria-current="page"]')).toHaveText(/คำสั่งซื้อและการส่งมอบ/);

    const store = menu.getByRole("button", { name: /^หน้าร้าน/ });
    await expect(store).toHaveAttribute("aria-expanded", "false");
    await store.click();
    await menu.getByRole("link", { name: "สี ฟอนต์ และธีม" }).click();
    await expect(page).toHaveURL(/\/admin\/settings\/theme$/);
    await expect(menu).toBeHidden();

    await openMenu();
    await expect(menu.locator('[aria-current="page"]')).toHaveText("สี ฟอนต์ และธีม");
});
