import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi } from "./helpers";

test("แอดมินตั้งราคาสติกเกอร์ล่วงหน้าและกลับมาใช้ยอดบวกได้", async ({ page, request }) => {
    const token = await adminToken(request);
    const coins = 169;
    const path = "/admin/line-stickers";
    const markup = { coins, retail_markup_satang: 900, reseller_markup_satang: 400 };
    await api(request, token, "PUT", `${path}/markup`, markup);

    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, path);
    const rate = page.getByRole("group", { name: "169 เหรียญ" });
    await rate.getByText("ตั้งราคาขายล่วงหน้า", { exact: true }).click();
    await rate.getByLabel("ราคาปลีก (บาท)").fill("70.50");
    await rate.getByLabel("ราคาตัวแทน (บาท)").fill("65.25");
    await rate.getByRole("button", { name: "ตั้งราคา", exact: true }).click();
    const readRate = async () => {
        const data = await api<{ rates: { coins: number }[] }>(request, token, "GET", path);
        return data.rates.find((row) => row.coins === coins);
    };
    await expect.poll(readRate).toMatchObject({
        pending_retail_satang: 7050,
        pending_reseller_satang: 6525,
        retail_markup_satang: null,
    });

    await page.reload();
    const pending = rate.getByText(/รอทุนที่รองรับราคาที่ตั้งไว้/);
    await expect(pending).toBeVisible();
    await rate.getByLabel("บวกปลีก (บาท)").fill("9");
    await rate.getByLabel("บวกตัวแทน (บาท)").fill("4");
    await rate.getByRole("button", { name: "บันทึก", exact: true }).click();
    await expect.poll(readRate).toMatchObject({ ...markup, pending_retail_satang: null, pending_reseller_satang: null });
    await expect(pending).toBeHidden();
});

test("แยกคิวตรวจราคา สินค้า และคำสั่งซื้อ LINE บนมือถือ", async ({ page, request }) => {
    const token = await adminToken(request);
    const path = "/admin/line-stickers";
    await api(request, token, "PUT", `${path}/markup`, { coins: 203, retail_markup_satang: 700, reseller_markup_satang: null });
    await page.setViewportSize({ width: 390, height: 844 });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, path);
    const tabs = page.getByRole("navigation", { name: "ส่วนจัดการ LINE" });
    await expect(tabs.getByRole("link", { name: "เรทราคา", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("group", { name: "203 เหรียญ" })).toBeVisible();
    await tabs.getByRole("link", { name: "คิวตรวจราคา" }).click();
    await expect(page.getByRole("heading", { name: "คิวตรวจราคา LINE" })).toBeVisible();
    await page.getByRole("searchbox", { name: "ค้นหาชื่อหรือรหัส" }).fill("38687701");
    await page.getByLabel("ประเภทสินค้า").selectOption("sticker");
    await page.getByLabel("สถานะตรวจราคา").selectOption("waiting");
    await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await expect(page).toHaveURL(/q=38687701/);
    await expect(page.getByRole("searchbox", { name: "ค้นหาชื่อหรือรหัส" })).toHaveValue("38687701");
    await expect(page.getByRole("link", { name: "เครดิตและการเชื่อมต่อ", exact: true })).toHaveAttribute("href", "/admin/settings?group=system#nethinat");
    await tabs.getByRole("link", { name: "สินค้า", exact: true }).click();
    await expect(page.getByRole("heading", { name: "เพิ่มสติกเกอร์" })).toBeVisible();
    await tabs.getByRole("link", { name: "คำสั่งซื้อ", exact: true }).click();
    await expect(page.getByRole("heading", { name: "การส่งล่าสุด" })).toBeVisible();
    await page.goto(`${path}?view=rates&coins=204#line-rate-204`);
    await expect(page.locator("#line-rate-204").getByLabel("บวกปลีก (บาท)")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
});
