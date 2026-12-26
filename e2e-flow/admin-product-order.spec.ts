import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, uniq } from "./helpers";

/** หน้าต่างจัดลำดับสินค้า (admin/product-sort-sheet.tsx) → หน้าหมวดของหน้าร้านต้องเรียงตาม */
test("จัดลำดับสินค้าในหมวด แล้วหน้าร้านเรียงตาม", async ({ page, request }, info) => {
    test.setTimeout(45_000);
    const admin = await adminToken(request);
    const id = uniq();
    const slug = `order-${id}`;
    const category = await api<{ id: string }>(request, admin, "POST", "/admin/categories", { name: `หมวดเรียง ${id}`, slug, parent_id: null });
    const names = ["ก", "ข", "ค"].map((n) => `แอป${n} ${id}`);
    for (const [i, name] of names.entries())
        await api(request, admin, "POST", "/admin/products", {
            category_id: category.id,
            slug: `${slug}-${i}`,
            name,
            status: "active",
            variants: [{ code: "a", name: "30 วัน", sale_price_satang: 4900, delivery_mode: "manual" }],
        });

    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/products/apps");
    await page.getByRole("button", { name: "จัดลำดับ" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("หมวดที่จะจัดลำดับ").selectOption({ label: `หมวดเรียง ${id}` });
    await expect(sheet.getByRole("listitem")).toHaveCount(3);
    // ลากตัวแรกไปท้าย แล้วใช้ลูกศรสลับสองตัวบน: ก ข ค → ข ค ก → ค ข ก
    await sheet.getByRole("listitem").nth(0).dragTo(sheet.getByRole("listitem").nth(2));
    await expect(sheet.getByRole("listitem").nth(2)).toContainText(names[0]!);
    await sheet.getByRole("button", { name: `เลื่อน ${names[2]} ขึ้น` }).click();
    await page.screenshot({ path: info.outputPath("sort.png") });
    await sheet.getByRole("button", { name: "บันทึกลำดับ" }).click();
    await expect(page.getByText("บันทึกลำดับแล้ว หน้าร้านเรียงตามนี้")).toBeVisible();

    await page.goto(`/products?category=${slug}`);
    const shown = page.locator("main").getByText(new RegExp(`^แอป[กขค] ${id}$`));
    await expect(shown).toHaveText([names[2]!, names[1]!, names[0]!]);
    await expect(page.getByLabel("เรียงตาม")).toHaveValue("manual");

    // กลับไปเรียงตามยอดขาย → ลำดับที่จัดเองต้องหาย
    await page.goto("/admin/products/apps");
    await page.getByRole("button", { name: "จัดลำดับ" }).click();
    await sheet.getByLabel("หมวดที่จะจัดลำดับ").selectOption({ label: `หมวดเรียง ${id}` });
    await expect(sheet.getByRole("listitem").nth(0)).toContainText(names[2]!);
    await sheet.getByRole("button", { name: "กลับไปเรียงตามยอดขาย" }).click();
    await page.getByRole("button", { name: "เรียงตามยอดขาย", exact: true }).click();
    await expect(page.getByText("กลับไปเรียงตามยอดขายแล้ว")).toBeVisible();
    // ยังไม่มียอดขาย = เรียงตามชื่อ
    await expect(sheet.getByRole("listitem").nth(0)).toContainText(names[0]!);
    await page.screenshot({ path: info.outputPath("reset.png") });
});
