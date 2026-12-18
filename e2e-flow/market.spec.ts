import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, uniq } from "./helpers";

/**
 * เทมเพลต market (ร้านแน่น) = หน้าแรกเริ่มต้น
 *   หน้าร้าน: components/features/home/store-showcase.tsx (data-variant="market")
 *   หัวเว็บ/ลิ้นชัก: components/layout/site-header.tsx (+ market-nav.tsx เมื่อ header = stack) + market-menu.tsx
 *   แถบล่าง: components/layout/mobile-bottom-nav.tsx (variant="market" = กระจก ตะกร้ากลาง)
 *   หลังบ้าน: components/features/admin/home-market-fields.tsx
 */
test("ร้านแน่นเป็นหน้าแรกเริ่มต้น โชว์สินค้าเป็นตาราง หัวเว็บแบบร้านแน่น และแถบล่างกระจก", async ({ page, request }) => {
    const token = await adminToken(request);
    const path = "/admin/settings/home_design";
    const previous = await api<Record<string, unknown>>(request, token, "GET", path);
    // migration 20270105003200_home_market_default.sql ตั้งค่าเริ่มต้นเป็น market
    expect(previous.template).toBe("market");
    const products: string[] = [];
    try {
        const [category] = await api<{ id: string }[]>(request, token, "GET", "/categories");
        for (let i = 0; i < 8; i++) {
            const product = await api<{ id: string }>(request, token, "POST", "/admin/products", {
                category_id: category!.id, slug: `market-${i}-${uniq()}`, name: `สินค้าทดสอบ ${i + 1}`, status: "active",
                short_description: "แพ็กเกจ 1 เดือน",
                variants: [{ code: "month", name: "1 เดือน", sale_price_satang: 5900 + i * 1000,
                    original_price_satang: 9900 + i * 1000, delivery_mode: "manual", stock_counter: 5 }],
            });
            products.push(product.id);
        }
        await api(request, token, "PUT", path, {
            template: "market", items: 12,
            signup_title: "รับโค้ดลดทันที", signup_text: "สมัครฟรี รับคูปองต้อนรับ",
            signup_image_path: "/secretary-avatars/03.webp",
            // หัวเว็บ 3 ชั้น (header = stack): แถบบนสุดแก้จากหลังบ้านได้ (home_design.topbar)
            header: "stack",
            topbar: [{ label: "ทดสอบแถบบนสุด", href: "" }, { label: "ไปหน้าสินค้า", href: "/products" }],
            topbar_right: [{ label: "ศูนย์ช่วยเหลือ", href: "/faq" }],
        });

        // ซ่อนป๊อปอัปประกาศ (เหมือน showcase.spec.ts) ให้ภาพหน้าจอเห็นหน้าร้านชัด
        const { announcements } = await api<{ announcements: { id: string }[] }>(request, token, "GET", "/storefront/content");
        if (announcements[0]) {
            await page.addInitScript((id) => sessionStorage.setItem("vzx-ann-hide", id), announcements[0].id);
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width: 1280, height: 1400 });
        await page.goto("/");
        const home = page.locator('[data-home-template="market"]');
        await expect(home).toBeVisible();
        // ปุ่มหมวดแบบไอคอน
        await expect(home.getByRole("navigation", { name: "หมวดสินค้า" }).getByRole("link", { name: "ขายดี" })).toBeVisible();
        // สินค้าแนะนำเป็นตารางหลายแถว (ไม่ใช่แถวเดียวเลื่อนข้าง)
        const all = home.getByRole("tabpanel", { name: "ทั้งหมด" });
        const count = await all.getByRole("listitem").count();
        expect(count).toBeGreaterThan(6);
        expect(count).toBeLessThanOrEqual(12);
        const tops = await all.getByRole("listitem").evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
        expect(new Set(tops).size).toBeGreaterThan(1);
        await expect(home.getByRole("region", { name: "สินค้ามาใหม่" })).toBeVisible();
        // คอม: ไม่มีเมนูข้างและแถบล่าง · หัวเว็บ 3 ชั้นมีช่องค้นหาและแถวเมนูหมวด
        await expect(page.locator("aside")).toHaveCount(0);
        await expect(page.getByRole("navigation", { name: "เมนูมือถือ" })).toBeHidden();
        await expect(page.locator("[data-store-header]").getByRole("searchbox", { name: "ค้นหาสินค้า" })).toBeVisible();
        await expect(page.getByRole("navigation", { name: "เมนูหมวด" }).getByRole("link", { name: "หน้าหลัก" })).toBeVisible();
        const header = page.locator("[data-store-header]");
        await expect(header.getByText("ทดสอบแถบบนสุด")).toBeVisible();
        await expect(header.getByRole("link", { name: "ไปหน้าสินค้า" })).toHaveAttribute("href", "/products");
        await expect(header.getByText("สินค้าอัปเดตทุกวัน")).toHaveCount(0);
        await expect(header.getByRole("link", { name: "ศูนย์ช่วยเหลือ" })).toHaveAttribute("href", "/faq");
        await expect(header.getByRole("link", { name: "ติดต่อเรา" })).toHaveCount(0);
        // แถบสมัครสมาชิกอยู่ล่างสุดของหน้า (นอกบล็อกร้านแน่น) และใช้ค่าจากหลังบ้าน
        const signup = page.locator('a[href="/register"][data-image]');
        await expect(signup).toContainText("รับโค้ดลดทันที");
        await expect(signup.locator("img")).toHaveAttribute("src", "/secretary-avatars/03.webp");
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => window.scrollTo({ top: 0 }));
        await page.screenshot({ path: "../test-results/market-desktop.png" });
        await page.screenshot({ path: "../test-results/market-desktop-full.png", fullPage: true });

        // หัวเว็บแถวเดียว (header ไม่ตั้ง = bar): โลโก้ซ้าย เมนูหลัก ไอคอนขวา · ไม่มีแถบบนสุด/ช่องค้นหากลาง/แถวเมนูหมวด
        await api(request, token, "PUT", path, { template: "market", topbar: [{ label: "ทดสอบแถบบนสุด", href: "" }] });
        await page.goto("/");
        await expect(header.getByRole("navigation", { name: "เมนูหลัก" }).getByRole("link", { name: "หน้าแรก" })).toBeVisible();
        await expect(header.getByRole("link", { name: "ค้นหาสินค้า" })).toBeVisible();
        await expect(header.getByRole("searchbox", { name: "ค้นหาสินค้า" })).toBeHidden();
        await expect(page.getByRole("navigation", { name: "เมนูหมวด" })).toHaveCount(0);
        await expect(header.getByText("ทดสอบแถบบนสุด")).toHaveCount(0);
        // โลโก้อยู่ซ้ายสุด ไอคอนเข้าระบบอยู่ขวาสุดของแถวเดียวกัน
        const logo = (await header.getByRole("link", { name: / หน้าแรก$/ }).boundingBox())!;
        const login = (await header.getByRole("link", { name: "เข้าสู่ระบบ" }).boundingBox())!;
        expect(Math.abs(logo.y + logo.height / 2 - (login.y + login.height / 2))).toBeLessThan(4);
        expect(logo.x).toBeLessThan(login.x);
        await page.screenshot({ path: "../test-results/market-desktop-bar.png" });
        await api(request, token, "PUT", path, { template: "market", items: 12,
            signup_title: "รับโค้ดลดทันที", signup_text: "สมัครฟรี รับคูปองต้อนรับ", signup_image_path: "/secretary-avatars/03.webp" });

        // มือถือ: แถบล่างกระจก ปุ่มชุดเดิม ตะกร้าอยู่กึ่งกลางแถบ
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/");
        const nav = page.getByRole("navigation", { name: "เมนูมือถือ" });
        await expect(nav.getByRole("link", { name: "หน้าแรก" })).toBeVisible();
        await expect(nav.getByRole("link", { name: "เข้าสู่ระบบ" })).toBeVisible();
        const bar = (await nav.boundingBox())!;
        const cart = (await nav.getByRole("button", { name: /ตะกร้าสินค้า/ }).boundingBox())!;
        expect(Math.abs(cart.x + cart.width / 2 - (bar.x + bar.width / 2))).toBeLessThan(2);
        // ลิ้นชัก ☰ แบบรูปอ้างอิง: เมนูหมวด + การ์ดสมาชิกพรีเมียม
        await page.getByRole("button", { name: "เปิดเมนูหลัก" }).click();
        const drawer = page.getByRole("navigation", { name: "เมนูหลัก (มือถือ)" });
        await expect(drawer.getByRole("link", { name: "สินค้าขายดี" })).toBeVisible();
        await expect(drawer.getByRole("link", { name: /สมาชิกพรีเมียม/ })).toBeVisible();
        await page.screenshot({ path: "../test-results/market-mobile-drawer.png" });
        await page.keyboard.press("Escape");
        // รอลิ้นชักปิด (ระหว่างเปิด เนื้อหาหลักถูกซ่อนจาก accessibility tree)
        await expect(drawer).toBeHidden();
        const columns = await all.getByRole("listitem").evaluateAll(items => new Set(items.map(item => item.getBoundingClientRect().left)).size);
        expect(columns).toBe(3);
        await page.evaluate(() => window.scrollTo({ top: 0 }));
        await page.screenshot({ path: "../test-results/market-mobile.png" });

        // ไม่ใช้รูป → แถบสมัครไม่มีรูป
        await api(request, token, "PUT", path, { template: "market", signup_image_path: null });
        await page.goto("/");
        await expect(page.locator('a[href="/register"][data-image]')).toHaveAttribute("data-image", "false");
        await expect(page.locator('a[href="/register"][data-image] img')).toHaveCount(0);
    } finally {
        await api(request, token, "PUT", path, previous);
        for (const id of products) {
            await request.delete(`http://localhost:${FLOW.api}/api/v1/admin/products/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
        }
    }
});
