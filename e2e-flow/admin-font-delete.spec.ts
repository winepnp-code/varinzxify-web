import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

test("ลบฟอนต์จากสต๊อกและหน้าแก้ไข ต้องยืนยันก่อนและยังเก็บใบอนุญาตเดิม", async ({ page, request }) => {
    const admin = await adminToken(request);
    const id = uniq();
    const list = "/admin/fonts";
    const family = await api<{ id: string }>(request, admin, "POST", "/admin/r/font_families", { name: `Family ${id}`, active: true });
    const create = (name: string) =>
        api<{ id: string; slug: string }>(request, admin, "POST", list, {
            name,
            category_id: family.id,
            status: "active",
            custom_prices: true,
            prices: [{ tier_code: "personal", sale_price_satang: 2900 }],
        });
    const name = `Sold ${id}`;
    const secondName = `Second ${id}`;
    const sold = await create(name);
    const other = await create(secondName);

    // ซื้อด้วยเครดิตจำลองในฐานทดสอบเพื่อยืนยันว่าเก็บถาวรแล้วลูกค้ายังมีใบเดิม
    const email = `buyer-${id}@e2e.local`;
    const buyer = await signUp(request, email, `test-${id}-buyer`, `u_${id}`);
    await api(request, admin, "POST", `/admin/customers/${buyer.id}/balance`, { set_satang: 5000, expected_satang: 0 });
    const product = await api<{ variants: { id: string }[] }>(request, buyer.token, "GET", `/products/${sold.slug}`);
    await api(request, buyer.token, "POST", "/cart", { variant_id: product.variants[0]!.id });
    await api(request, buyer.token, "POST", "/orders", {
        payment_method: "wallet", email, accept_terms: true, idempotency_key: randomUUID(),
    });
    const licenses = () => api<{ id: string; status: string; font: { id: string } }[]>(request, buyer.token, "GET", "/fonts/licenses");
    const [license] = await licenses();
    expect(license).toMatchObject({ status: "active", font: { id: sold.id } });

    const deleteButton = (font: string) => page.getByRole("button", { name: `ลบฟอนต์ ${font}`, exact: true });
    const dialog = page.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: "ยืนยันการลบ" });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, list);
    await deleteButton(name).click();
    await expect(dialog).toContainText(name);
    await dialog.getByRole("button", { name: "ยกเลิก" }).click();
    await expect(dialog).toBeHidden();
    await deleteButton(name).click();
    await confirm.click();
    await expect(deleteButton(name)).toHaveCount(0);
    await expect(deleteButton(secondName)).toBeVisible();
    await expect(await licenses()).toContainEqual(expect.objectContaining({ id: license!.id, status: "active" }));
    const detail = await request.get(`http://localhost:${FLOW.api}/api/v1/products/${sold.slug}`);
    expect(detail.status()).toBe(404);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${list}/${other.id}`);
    await deleteButton(secondName).click();
    await confirm.click();
    await expect(page).toHaveURL(list);
    await expect(page.getByRole("heading", { name: "ฟอนต์ทั้งหมด", exact: true })).toBeVisible();
    await expect(deleteButton(secondName)).toHaveCount(0);
    for (const font of [sold, other]) {
        const archived = await api(request, admin, "GET", `${list}/products/${font.id}`);
        expect(archived).toMatchObject({ product: { status: "archived" } });
    }
});
