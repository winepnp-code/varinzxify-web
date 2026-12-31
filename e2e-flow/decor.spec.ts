import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { addToCartAndCheckout, adminToken, api, createStockedProduct, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";

// ตกแต่งร้าน (/admin/settings/effects): เลือกชุด → บันทึก → หน้าร้านเปลี่ยน กดปุ่มทะลุลายได้ และฉลองตอนซื้อสำเร็จ
const PATH = "/admin/settings/effects";

test("แอดมินเลือกชุดจิ้งจอก → หน้าร้านมีลายพื้นหลัง ไม่บังการคลิก ลูกค้าปิดเองได้", async ({ page, request }) => {
    const token = await adminToken(request);
    const original = await api<Record<string, unknown>>(request, token, "GET", PATH);
    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin");
        // เมนูต้องกดได้ (เดิมเป็น "เร็ว ๆ นี้")
        await page.getByRole("button", { name: "หน้าร้าน", exact: true }).click();
        await page.getByRole("link", { name: "ตกแต่งร้าน (สี เอฟเฟกต์ เพลง)" }).click();
        await page.getByRole("link", { name: "เอฟเฟกต์", exact: true }).click();
        const fox = page.getByRole("button", { name: /จิ้งจอกน้อย/ });
        await fox.click();
        await expect(fox).toHaveAttribute("aria-pressed", "true");
        await page.getByRole("button", { name: "ลองดูการฉลอง ซื้อสำเร็จ" }).click();
        await expect(page.locator("[data-celebration]")).toBeAttached();
        await expect(page.locator("[data-celebration]")).toHaveCount(0); // เล่นจบแล้วเอาออกเอง
        await page.getByRole("button", { name: "บันทึก", exact: true }).click();
        await expect(page.getByText("บันทึกแล้ว").first()).toBeVisible();
        // ปฏิทินเทศกาลเดิมต้องไม่หาย
        expect(await api(request, token, "GET", PATH)).toMatchObject({
            schedule: original.schedule,
            floating: { enabled: true, effect: "foxes" },
            background: { enabled: true, pattern: "foxes" },
        });

        await hideAnnouncement(page, request, token);
        await page.goto("/products");
        await expect(page.locator("[data-store-pattern]")).toBeAttached();
        await expect(page.locator("[data-festive-canvas]")).toBeAttached();
        for (const layer of ["[data-store-pattern]", "[data-festive-canvas]"])
            await expect(page.locator(layer)).toHaveCSS("pointer-events", "none");

        await page.evaluate(() => localStorage.setItem("vzx-effect", "off"));
        await page.reload();
        await expect(page.locator("[data-store-pattern], [data-festive-canvas]")).toHaveCount(0);
    } finally {
        await api(request, token, "PUT", PATH, original);
    }
});

test("ซื้อสำเร็จแล้วฉลองครั้งเดียว รีเฟรชไม่เล่นซ้ำ", async ({ page, request }) => {
    const token = await adminToken(request);
    const original = await api<Record<string, unknown>>(request, token, "GET", PATH);
    const on = (effect: string) => ({ enabled: true, effect });
    try {
        await api(request, token, "PUT", PATH, {
            ...original,
            celebrate: { purchase: on("confetti"), topup: on("coins"), reward: on("stars") },
        });
        const product = await createStockedProduct(request, token, 3900);
        const id = uniq();
        const email = `cheer-${id}@e2e.local`;
        const member = await signUp(request, email, "E2ePass8", `c_${id}`.slice(0, 20));
        await api(request, token, "POST", `/admin/customers/${member.id}/balance`, {
            set_satang: 10_000,
            expected_satang: 0,
            credit: true,
        });
        await loginUi(page, email, "E2ePass8");
        await addToCartAndCheckout(page, product);
        await page.getByText("ยอดเงินในกระเป๋า").click();
        await page.getByRole("checkbox").last().check();
        await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
        await expect(page.getByText("ชำระเงินสำเร็จ").first()).toBeVisible();
        await expect(page.locator("[data-celebration]")).toBeAttached();
        await expect(page.locator("[data-celebration]")).toHaveCount(0);
        await page.reload();
        await expect(page.getByText("ชำระเงินสำเร็จ").first()).toBeVisible();
        await page.waitForTimeout(1000);
        await expect(page.locator("[data-celebration]")).toHaveCount(0);
    } finally {
        await api(request, token, "PUT", PATH, original);
    }
});
