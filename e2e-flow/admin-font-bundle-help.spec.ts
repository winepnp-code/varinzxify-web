import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, uniq } from "./helpers";

test.use({ hasTouch: true });

test("ชี้หรือแตะป้ายชุดว่างเพื่อดูวิธีแก้ แล้วเปิดการตั้งค่าของฟอนต์นั้น", async ({ page, request }) => {
    const token = await adminToken(request);
    const id = uniq();
    const name = `Bundle ${id}`;
    const family = await api<{ id: string }>(request, token, "POST", "/admin/r/font_families", { name: `Family ${id}`, active: true });
    const create = (name: string) => api<{ id: string }>(request, token, "POST", "/admin/fonts", {
        name,
        category_id: family.id,
        status: "draft",
        custom_prices: true,
        prices: [{ tier_code: "personal", sale_price_satang: 2900 }],
    });
    const font = await create(name);
    const old = await create(`Old ${id}`);
    const single = await create(`Single ${id}`);
    const path = `/admin/fonts/products/${font.id}`;
    // จำลองชุดเดิมที่สมาชิกถูกเก็บถาวร จึงไม่มีฟอนต์ที่ใช้ได้เหลืออยู่
    await api(request, token, "PUT", path, { is_bundle: true, bundle_font_ids: [old.id] });
    const archive = await request.delete(`http://localhost:${FLOW.api}/api/v1/admin/products/${old.id}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    expect(archive.status()).toBe(204);
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/fonts");

    const row = page.locator("tr").filter({ hasText: name });
    const badge = row.getByRole("button", { name: "ชุดยังไม่มีฟอนต์" });
    const tip = page.getByRole("tooltip");
    await badge.hover();
    await expect(tip).toContainText("ยังไม่มีฟอนต์เดี่ยวที่ใช้ได้");
    await expect(tip).toContainText("ขายตัวเดียว");
    await page.mouse.move(0, 0, { steps: 12 });
    await expect(tip).toBeHidden();
    await badge.focus();
    await expect(tip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();

    await page.setViewportSize({ width: 390, height: 844 });
    await badge.tap();
    const help = page.getByRole("dialog", { name: "ชุดยังไม่มีฟอนต์" });
    await expect(help).toContainText("ขายเป็นชุด");
    await expect(tip).toBeHidden();
    await help.getByRole("link", { name: "ไปตั้งค่าชุดฟอนต์" }).tap();
    await expect(page).toHaveURL(`/admin/fonts/${font.id}#font-bundle`);
    const bundle = page.getByRole("checkbox", { name: /สินค้านี้เป็น «ชุดฟอนต์»/ });
    await expect(bundle).toBeInViewport();
    const save = page.getByRole("button", { name: "บันทึกข้อมูลฟอนต์" });
    const priceSave = page.getByRole("button", { name: "บันทึกข้อมูลและราคา" });
    await expect(save).toBeDisabled();
    await expect(priceSave).toBeDisabled();
    await expect(page.locator("#font-bundle-hint")).toContainText("อย่างน้อย 1 ตัว");
    await expect(page.getByRole("checkbox", { name: new RegExp(`Old ${id}`) })).toHaveCount(0);
    const member = page.getByRole("checkbox", { name: new RegExp(`Single ${id}`) });
    await member.check();
    await expect(save).toBeEnabled();
    await expect(priceSave).toBeEnabled();
    await expect(page.getByText("ยังขาดไฟล์ขาย 1 ตัว")).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(`อัปโหลดไฟล์ของ Single ${id}`) }))
        .toHaveAttribute("href", `/admin/fonts/${single.id}#font-sale-file`);
    const search = page.getByRole("searchbox", { name: "ค้นหาฟอนต์ในร้าน" });
    await search.fill("ไม่พบฟอนต์ชื่อนี้");
    await expect(page.getByText("ไม่พบฟอนต์ที่ค้นหา")).toBeVisible();
    await search.clear();
    await expect(member).toBeChecked();
    await member.uncheck();
    await expect(save).toBeDisabled();
    await expect(priceSave).toBeDisabled();
    await member.check();
    await save.click();
    await expect(page).toHaveURL("/admin/fonts");
    await expect(row).toContainText("ชุด 1 ฟอนต์");
    const data = await api(request, token, "GET", path);
    expect(data).toMatchObject({ is_bundle: true, bundle_font_ids: [single.id] });
    await row.getByRole("button", { name: "ไม่มีไฟล์ขาย" }).tap();
    const memberHelp = page.getByRole("dialog", { name: "ไม่มีไฟล์ขาย" });
    await expect(memberHelp).toContainText("มีฟอนต์ในชุดที่ยังขาดไฟล์ขาย");
    await memberHelp.getByRole("link", { name: "ไปตั้งค่าชุดฟอนต์" }).tap();
    await expect(page).toHaveURL(`/admin/fonts/${font.id}#font-bundle`);
    await expect(member).toBeChecked();
    await bundle.uncheck();
    await save.click();
    await expect(page).toHaveURL("/admin/fonts");
    await expect(row).toContainText("ไม่มีไฟล์ขาย");
    await expect(badge).toHaveCount(0);
    await row.getByRole("button", { name: "ไม่มีไฟล์ขาย" }).tap();
    const fileHelp = page.getByRole("dialog", { name: "ไม่มีไฟล์ขาย" });
    await expect(fileHelp).toContainText("ไฟล์ตัวอย่างใช้ทดลองพิมพ์เท่านั้น");
    await fileHelp.getByRole("link", { name: "ไปอัปโหลดไฟล์ขาย" }).tap();
    await expect(page.locator("#font-sale-file")).toBeInViewport();
});
