import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, createStockedProduct, loginUi, uniq } from "./helpers";

/** หน้าสินค้าแยกกลุ่ม /admin/products/apps และ /admin/products/wepay (components/features/admin/product-list.tsx) */
test("หลังบ้านแยกหน้าแอปพรีเมียมกับ wePAY กดเข้าจากเมนูได้เลย", async ({ page, request }, info) => {
    test.setTimeout(45_000);
    const admin = await adminToken(request);
    const app = await createStockedProduct(request, admin);
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const id = uniq();
    const wepay = `เติมมือถือแยกหน้า ${id}`;
    await api(request, admin, "POST", "/admin/products", {
        category_id: category!.id,
        slug: `e2e-split-${id}`,
        name: wepay,
        kind: "mobile",
        status: "active",
        variants: [20, 50, 90, 100, 200].map((n) => ({
            code: `w${n}`,
            name: `เติม ${n} บาท`,
            sale_price_satang: (n + 2) * 100,
            delivery_mode: "provider",
            provider_sku: `wepay.mtopup.12CALL.${n}`,
        })),
    });

    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin");
    const menu = page.getByRole("complementary");
    const row = (name: string) => page.getByRole("row").filter({ hasText: name });

    // หน้าแรกของหลังบ้าน: เมนูสินค้ากางให้เลย ไม่ต้องกดเปิดกลุ่มก่อน
    // ลำดับในหมวดสินค้า: ทั้งหมดมาก่อน แล้วค่อยสต๊อกและหน้าแยกตามกลุ่ม
    const texts = (await menu.getByRole("link").allInnerTexts()).join("|");
    const order = ["สินค้าทั้งหมด", "สต๊อกทั่วไป", "แอปพรีเมียม", "สินค้า wePAY"].map((t) => texts.indexOf(t));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    await menu.getByRole("link", { name: /แอปพรีเมียม/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "แอปพรีเมียม · สินค้าและราคา" })).toBeVisible();
    // สินค้ากับสต๊อกอยู่แถบเดียวกัน สลับไปกลับได้ และเมนูยังไฮไลต์อันเดิม
    const premium = page.getByRole("navigation", { name: "แอปพรีเมียม" });
    await premium.getByRole("link", { name: "เพิ่มสต๊อก" }).click();
    await expect(page).toHaveURL(/\/admin\/premium\?tab=stock/);
    await expect(menu.locator('[aria-current="page"]')).toContainText("แอปพรีเมียม");
    await premium.getByRole("link", { name: "สินค้าและราคา" }).click();
    await expect(page).toHaveURL(/\/admin\/products\/apps$/);
    await page.getByPlaceholder("ชื่อสินค้าหรือ slug").fill(app.name);
    await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await expect(row(app.name)).toContainText("เหลือ 2");
    await page.screenshot({ path: info.outputPath("apps.png"), fullPage: true });
    // เลือกคอลัมน์: เปิดสต๊อกรวม ปิดขายแล้ว → จำไว้หลังโหลดใหม่ แล้วกลับเป็นค่าเริ่มต้นได้
    const column = (name: string) => page.getByRole("columnheader", { name, exact: true });
    await expect(column("สต๊อกรวม")).toHaveCount(0);
    await page.getByRole("button", { name: "แสดงคอลัมน์" }).click();
    await page.getByLabel("สต๊อกรวม").check();
    await page.getByLabel("ขายแล้ว").uncheck();
    await expect(column("สต๊อกรวม")).toBeVisible();
    await expect(column("ขายแล้ว")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("columns.png") });
    await page.reload();
    await expect(column("สต๊อกรวม")).toBeVisible();
    await expect(column("ขายแล้ว")).toHaveCount(0);
    await page.getByRole("button", { name: "แสดงคอลัมน์" }).click();
    await page.getByRole("button", { name: "กลับเป็นค่าเริ่มต้น" }).click();
    await expect(column("ขายแล้ว")).toBeVisible();
    await expect(column("สต๊อกรวม")).toHaveCount(0);
    await page.keyboard.press("Escape");
    // กรอง "สินค้าหมด" แล้วต้องไม่เจอ เพราะยังเหลือ 2
    await page.locator("select[name=stock]").selectOption("out");
    await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await expect(page.getByText("ไม่พบสินค้าตามเงื่อนไข")).toBeVisible();

    await menu.getByRole("link", { name: "สินค้า wePAY" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "สินค้า wePAY" })).toBeVisible();
    await expect(row(wepay)).toContainText("ดูอีก 1 แพ็กเกจ");
    await expect(row(app.name)).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("wepay.png"), fullPage: true });
    await page.getByRole("link", { name: "จ่ายบิล", exact: true }).click();
    await expect(page).toHaveURL(/kind=bill/);
    await expect(row(wepay)).toHaveCount(0);

    // มือถือ: ไม่ล้นจอ
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin/products/wepay");
    await expect(row(wepay)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("wepay-mobile.png") });

    // ลบ = หายจากหน้านี้
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("button", { name: `ลบ ${wepay}` }).click();
    await page.getByRole("button", { name: "ยืนยันการลบ" }).click();
    await expect(row(wepay)).toHaveCount(0);
});

/** แพ็กเกจที่ส่งจากสต๊อกกับแอดมินส่งเอง อยู่สินค้าเดียวกันแล้วต้องตรงแนว (PackageLine ใน product-list.tsx) */
test("แถวแพ็กเกจในตารางสินค้าตรงแนวกันทุกขนาดจอ", async ({ page, request }) => {
    const admin = await adminToken(request);
    const categories = await api<{ id: string; kind: string }[]>(request, admin, "GET", "/categories");
    const id = uniq();
    const name = `ตรงแนว ${id}`;
    const pack = (code: string, days: string, baht: number, more: object) => ({ code, name: days, sale_price_satang: baht * 100, ...more });
    await api(request, admin, "POST", "/admin/products", {
        category_id: (categories.find((c) => c.kind === "app") ?? categories[0]!).id,
        slug: `e2e-align-${id}`,
        name,
        status: "active",
        variants: [
            pack("d7", "7 วัน", 52, { delivery_mode: "inventory" }),
            pack("d365", "เมลลูกค้า 365 วัน", 1290, { delivery_mode: "inventory" }),
            pack("d30", "30 วัน", 129, { delivery_mode: "manual", stock_counter: 20 }),
        ],
    });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, `/admin/products?q=${encodeURIComponent(name)}`);
    const row = page.getByRole("row").filter({ hasText: name });
    // ส่งเองไม่มีปุ่มสต๊อก แต่บอกวิธีส่งไว้ที่ช่องเดียวกัน
    await expect(row.getByRole("link", { name: /^จัดการสต๊อก/ })).toHaveCount(2);
    await expect(row.getByText("แอดมินส่งเอง")).toBeVisible();
    for (const width of [1700, 1280, 390]) {
        await page.setViewportSize({ width, height: 900 });
        // ขอบขวาของช่องปุ่ม (ช่องสุดท้ายของแต่ละแถว) และขอบขวา/ซ้ายของราคา ต้องเท่ากันทุกแถว
        const edges = await row.getByRole("listitem").evaluateAll((lines) =>
            lines.map((line) => {
                const price = line.querySelector("b")!.getBoundingClientRect();
                const action = line.lastElementChild!.getBoundingClientRect();
                return `${Math.round(innerWidth >= 1536 ? price.right : price.left)} ${Math.round(action.right)}`;
            }),
        );
        expect(edges).toHaveLength(3);
        expect(new Set(edges).size, `จอ ${width}: ${edges.join(" | ")}`).toBe(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
