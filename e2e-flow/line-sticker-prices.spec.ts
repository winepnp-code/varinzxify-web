import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi } from "./helpers";

test("แอดมินตั้งราคาสติกเกอร์ล่วงหน้าระหว่างรอทุน และ API ยอดบวกแทนราคาที่ตั้งรอได้", async ({ page, request }) => {
    const token = await adminToken(request);
    const coins = 169;
    const path = "/admin/line-stickers";
    const markup = { coins, retail_markup_satang: 900, reseller_markup_satang: 400 };
    await api(request, token, "PUT", `${path}/markup`, markup);

    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, path);
    const rate = page.getByRole("group", { name: "169 เหรียญ" });
    const planned = rate.locator("details");
    await expect(rate).toContainText("ยังไม่มีทุนของระดับนี้");
    await planned.getByText("ตั้งราคาขายล่วงหน้า", { exact: true }).click();
    await planned.getByLabel("ราคาปลีก (บาท)").fill("70.50");
    await planned.getByLabel("ราคาตัวแทน (บาท)").fill("65.25");
    await planned.getByRole("button", { name: "ตั้งราคา", exact: true }).click();
    const readRate = async () => {
        const data = await api<{ rates: { coins: number }[] }>(request, token, "GET", path);
        return data.rates.find((row) => row.coins === coins);
    };
    await expect.poll(readRate).toMatchObject({
        cost_satang: null,
        pending_retail_satang: 7050,
        pending_reseller_satang: 6525,
        retail_markup_satang: null,
        reseller_markup_satang: null,
    });

    await page.reload();
    const pending = rate.getByText(/รอทุนที่รองรับราคาที่ตั้งไว้/);
    await expect(pending).toBeVisible();
    await planned.getByText("ตั้งราคาขายล่วงหน้า", { exact: true }).click();
    await expect(planned.getByLabel("ราคาปลีก (บาท)")).toHaveValue("70.5");
    await expect(planned.getByLabel("ราคาตัวแทน (บาท)")).toHaveValue("65.25");
    // ฟอร์มราคาขายเต็มต้องมีทุนจาก Nethinat ก่อน จึงทดสอบการแทนที่ราคาที่ตั้งรอผ่าน API เดิมในฐานจำลอง
    await api(request, token, "PUT", `${path}/markup`, markup);
    await expect.poll(readRate).toMatchObject({ ...markup, pending_retail_satang: null, pending_reseller_satang: null });
    await page.reload();
    await expect(rate).toBeVisible();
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
    const missing = page.getByRole("group", { name: "204 เหรียญ" });
    await expect(missing).toHaveAttribute("id", "line-rate-204");
    await expect(missing).toContainText("ยังไม่มีทุนของระดับนี้");
    await missing.getByText("ตั้งราคาขายล่วงหน้า", { exact: true }).click();
    await expect(missing.getByLabel("ราคาปลีก (บาท)")).toBeEditable();
    await expect(missing.getByLabel("ราคาตัวแทน (บาท)")).toBeEditable();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
});
