import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

/**
 * เครื่องพิมพ์ใบสรุปหลังซื้อ (components/features/account/receipt-printer.tsx) บนจอมือถือ
 *   จ่ายด้วยกระเป๋า → /payment พิมพ์ใบที่มีรายการและยอดจริง → หน้าคำสั่งซื้อแสดงใบเดิม · สีเครื่องเปลี่ยนตามธีมร้าน
 * VARINZXIFY_SHOT_DIR = โฟลเดอร์เก็บภาพหน้าจอ (ไม่ตั้ง = ไม่ถ่าย)
 */
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

const SHOTS = process.env.VARINZXIFY_SHOT_DIR;
const PRODUCTS = [
    { name: "YouTube Premium", variant: "1 เดือน", price: 5900, quantity: 2 },
    { name: "Canva Pro", variant: "1 ปี (ต่อเมลเดิม)", price: 14900, quantity: 1 },
    { name: "Netflix Premium 4K จอส่วนตัว", variant: "30 วัน", price: 12900, quantity: 1 },
];

test("จ่ายเงินแล้วเครื่องพิมพ์ใบสรุปตามคำสั่งซื้อจริง และสีตามธีมร้าน", async ({ page, request }) => {
    const admin = await adminToken(request);
    const id = uniq();
    const email = `printer-${id}@e2e.local`;
    const customer = await signUp(request, email, "E2ePass8", `p_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
        set_satang: 100_000,
        expected_satang: 0,
        credit: true,
    });
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    for (const [n, p] of PRODUCTS.entries()) {
        const slug = `printer-${n}-${id}`;
        await api(request, admin, "POST", "/admin/products", {
            category_id: category!.id,
            slug,
            name: p.name,
            status: "active",
            variants: [
                {
                    code: "e2e",
                    name: p.variant,
                    sale_price_satang: p.price,
                    cost_price_satang: null,
                    delivery_mode: "inventory",
                },
            ],
        });
        const { variants } = await api<{ variants: { id: string }[] }>(request, admin, "GET", `/products/${slug}`);
        await api(request, admin, "POST", "/admin/inventory", {
            variant_id: variants[0]!.id,
            rows: [1, 2].map((k) => ({ secret: `E2E-${id}-${n}-${k}` })),
        });
        await api(request, customer.token, "POST", "/cart", { variant_id: variants[0]!.id, quantity: p.quantity });
    }

    const printer = page.getByRole("region", { name: "ใบสรุปคำสั่งซื้อ" });
    const body = printer.locator("[class*=body]").first();
    /** หยุดแอนิเมชันของเครื่องที่วินาทีนี้ (null = ไปจบ) แล้วถ่ายภาพ */
    const shot = async (name: string, at: number | null = null, full = false, width = 390) => {
        if (!SHOTS) return;
        await printer.evaluate((el, ms) => {
            for (const a of el.getAnimations({ subtree: true })) {
                if (ms === null) a.finish();
                else {
                    a.pause();
                    a.currentTime = ms;
                }
            }
        }, at);
        // ขยายจอให้สูงพอ แถบเมนูล่างจะไม่บังใบสรุป
        const size = page.viewportSize()!;
        await page.setViewportSize({ width, height: 1500 });
        await (full ? page : printer).screenshot({ path: `${SHOTS}/${name}.png` });
        await page.setViewportSize(size);
    };

    await loginUi(page, email, "E2ePass8");
    await page.goto("/checkout");
    await page.getByText("ยอดเงินในกระเป๋า").click();
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).toHaveURL(/\/payment\?order=/);
    const orderId = new URL(page.url()).searchParams.get("order")!;
    const order = await api<{ order_no: string }>(request, customer.token, "GET", `/orders/${orderId}`);

    await expect(printer).toHaveAttribute("data-printing", "true");
    for (const text of [order.order_no, ...PRODUCTS.map((p) => p.name), "฿396", "ชำระแล้ว"])
        await expect(printer.getByText(text).first()).toBeVisible();
    await shot("payment-1-start", 1300);
    await shot("payment-2-middle", 2300);
    await shot("payment-3-done");
    await shot("payment-page", null, true);

    await page.getByRole("link", { name: "ดูคำสั่งซื้อ" }).click();
    await expect(page).toHaveURL(new RegExp(`/account/orders/${orderId}`));
    await expect(printer.getByText("฿396")).toBeVisible();
    // มือถือไม่มีเนื้อหาล้นจอด้านข้าง
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await shot("order-page", null, true);
    await shot("order-desktop", null, true, 1440);
    // หน้าสถานะเติมเกมใช้ใบเดียวกัน (order-receipt.tsx)
    await page.goto(`/games/orders/${orderId}`);
    await expect(printer.getByText("฿396")).toBeVisible();
    await page.goto(`/account/orders/${orderId}`);
    const before = await body.evaluate((el) => getComputedStyle(el).backgroundImage);

    // แอดมินเปลี่ยนธีม → เครื่องเปลี่ยนสีตามโดยไม่ต้องแก้อะไร
    const old = await api<{ theme: unknown }>(request, admin, "GET", "/storefront/settings");
    const adminPage = await (await page.context().browser()!.newContext()).newPage();
    try {
        await loginUi(adminPage, FLOW.adminEmail, FLOW.adminPassword, "/admin/settings/theme");
        for (const theme of ["กลางคืน", "จิ้งจอกกลาส"]) {
            await adminPage.getByRole("button", { name: theme, exact: true }).click();
            await adminPage.getByRole("button", { name: "บันทึกธีม" }).click();
            await expect(adminPage.getByText("บันทึกธีมแล้ว").last()).toBeVisible();
            await page.reload();
            await expect.poll(() => body.evaluate((el) => getComputedStyle(el).backgroundImage)).not.toBe(before);
            await shot(`theme-${theme === "กลางคืน" ? "night" : "fox"}`, null, true);
        }
    } finally {
        await api(request, admin, "PUT", "/admin/settings/theme", old.theme);
        await adminPage.context().close();
    }
});
