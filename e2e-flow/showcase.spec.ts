import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { formatTHB } from "../src/lib/validators/money";
import { adminToken, api, uniq } from "./helpers";

test("แบนเนอร์ใหญ่ใช้ข้อมูลร้านและเลื่อนดูได้ทั้งจอใหญ่และมือถือ", async ({ page, request }) => {
    const token = await adminToken(request);
    const path = "/admin/settings/home_design";
    const previous = await api<Record<string, unknown>>(request, token, "GET", path);
    const created: string[] = [];
    const products: string[] = [];
    try {
        await api(request, token, "PUT", path, { template: "showcase" });
        const [category] = await api<{ id: string }[]>(request, token, "GET", "/categories");
        for (const [icon, name, price] of [
            ["youtube-music", "YouTube Music", 12900], ["apple-tv", "Apple TV", 9900], ["google-play", "Google Play", 15900],
        ] as const) {
            const product = await api<{ id: string }>(request, token, "POST", "/admin/products", {
                category_id: category!.id, slug: `${icon}-${uniq()}`, icon: `brand:${icon}`, name, status: "active",
                short_description: "แพ็กเกจ 1 เดือน",
                variants: [{ code: "month", name: "1 เดือน", sale_price_satang: price, original_price_satang: price + 4000,
                    delivery_mode: "manual", stock_counter: 5 }],
            });
            products.push(product.id);
        }
        const { announcements } = await api<{ announcements: { id: string }[] }>(request, token, "GET", "/storefront/content");
        if (announcements[0]) {
            await page.addInitScript((id) => sessionStorage.setItem("vzx-ann-hide", id), announcements[0].id);
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width: 1280, height: 1200 });
        await page.goto("/");
        const home = page.locator('[data-home-template="showcase"]');
        const carousel = home.getByRole("region", { name: "แบนเนอร์หลัก" });
        await expect(carousel).toBeVisible();
        await expect(carousel.getByRole("button", { name: "แบนเนอร์ถัดไป" })).toHaveCount(0);
        const menu = home.getByRole("navigation", { name: "เมนูหมวด" });
        await expect(menu.getByRole("link", { name: "ตรวจสอบคำสั่งซื้อ" })).toHaveAttribute("href", "/orders");
        await expect(menu.locator('a[href="/account/favorites"]')).toHaveCount(0);
        await expect(menu.getByRole("link", { name: "แอปพรีเมียม" })).toBeVisible();
        await expect(home.locator('a[href="/register"]')).toBeVisible();
        const deals = home.getByRole("region", { name: "ดีลพิเศษวันนี้" });
        await expect(deals.getByRole("listitem")).toHaveCount(5);
        // นาฬิกาหัวข้อ (shelf-tabs.tsx) ตัวเดียว · การ์ด Flash Sale นับถอยหลังเฉพาะสินค้าที่ตั้งวันจบ (deal-rail.tsx) และไม่ใช่ role="timer"
        // สินค้าในเทสต์นี้ลดราคาเฉยๆ ไม่มีวันจบ → ตัวนับต้องขึ้น (นับถึงเที่ยงคืน) ห้ามหาย (เจ้าของสั่ง 2026-12-24)
        //   กันแบบเร็วอีกชั้นใน npm run typecheck ← scripts/check-deal-clock.mjs
        const timer = deals.getByRole("timer");
        await expect(timer).toHaveCount(1);
        await expect(timer).toBeVisible();
        await expect(timer).toContainText("สิ้นสุดใน");
        await expect(timer).toHaveText(/\d{2}\s*:\s*\d{2}\s*:\s*\d{2}/);
        // เดินจริง (ไม่ค้างที่ค่าเดิม)
        const first = await timer.textContent();
        await expect(timer).not.toHaveText(first!, { timeout: 3_000 });
        // แถว Flash Sale เลื่อนได้ (deal-rail.tsx): กดถัดไป = จุดที่ 2 และแถวเลื่อนจริง
        await deals.getByRole("button", { name: "ดีลถัดไป" }).click();
        await expect(deals.getByRole("button", { name: "ไปดีลที่ 2" })).toHaveAttribute("aria-current", "true");
        expect(await deals.getByRole("list").evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
        const all = home.getByRole("tabpanel", { name: "ทั้งหมด" });
        await expect(all.getByRole("listitem")).toHaveCount(6);
        for (const group of [deals, all]) {
            const tops = await group.getByRole("listitem").evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
            expect(new Set(tops).size).toBe(1);
        }
        expect((await menu.boundingBox())!.x).toBeLessThan((await deals.boundingBox())!.x);
        const netflix = all.locator('a[href="/products/netflix"]');
        const { variants } = await api<{ variants: { sale_price_satang: number; available: number }[] }>(
            request, token, "GET", "/products/netflix",
        );
        const prices = variants.map(({ sale_price_satang }) => sale_price_satang);
        await expect(netflix).toContainText(formatTHB(Math.min(...prices)));
        await home.getByRole("tab", { name: "แอปพรีเมียม" }).click();
        await expect(home.getByRole("tabpanel", { name: "แอปพรีเมียม" })).toBeVisible();
        await home.getByRole("tab", { name: "ทั้งหมด" }).click();
        await page.evaluate(() => window.scrollTo({ top: 0 }));
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: "../test-results/showcase-desktop.png" });
        // ทดสอบอัปโหลดผ่านที่เก็บรูปจำลอง โดยใช้ไฟล์ตัวอย่างเดิมของโปรเจกต์
        const upload = await api<{ path: string; token: string }>(request, token, "POST", "/admin/uploads", {
            kind: "banner", content_type: "image/png",
        });
        const storage = `http://localhost:${FLOW.api}/local-supabase/storage/v1`;
        const uploaded = await request.put(`${storage}/object/upload/sign/product-images/${upload.path}`, {
            params: { token: upload.token },
            data: await readFile("docs/sample-banners/banner-2-vip.png"),
            headers: { "content-type": "image/png" },
        });
        expect(uploaded.ok()).toBe(true);
        for (const [sort, title] of ["แบนเนอร์ทดสอบ ก", "แบนเนอร์ทดสอบ ข"].entries()) {
            const result = await api<{ id: string }>(request, token, "POST", "/admin/r/banners", {
                placement: "hero", title, link: "/categories", sort: sort + 2,
                image_path: sort === 0 ? upload.path : null,
            });
            created.push(result.id);
        }
        await page.reload();
        const next = carousel.getByRole("button", { name: "แบนเนอร์ถัดไป" });
        await next.click();
        await expect(carousel.getByRole("link", { name: "แบนเนอร์ทดสอบ ก" })).toHaveAttribute("href", "/categories");
        await expect(carousel.getByLabel("ไปแบนเนอร์ที่ 2")).toHaveAttribute("aria-current", "true");
        const photo = carousel.getByRole("img", { name: "แบนเนอร์ทดสอบ ก" });
        await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
        await expect(photo).toHaveCSS("object-fit", "contain");
        await page.screenshot({ path: "../test-results/showcase-image.png" });
        await next.press("ArrowLeft");
        await expect(carousel.getByLabel("ไปแบนเนอร์ที่ 1")).toHaveAttribute("aria-current", "true");
        await page.setViewportSize({ width: 1280, height: 1550 });
        await page.mouse.move(10, 10);
        await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
        const heroTop = await home.evaluate((element) => element.getBoundingClientRect().top);
        await page.screenshot({
            path: "../test-results/showcase-gallery.png",
            clip: { x: 0, y: heroTop + 10, width: 1280, height: 1000 },
        });
        await page.screenshot({ path: "../test-results/showcase-carousel.png" });
        const fold = home.getByRole("button", { name: "พับเมนู" });
        const header = page.locator("[data-store-header]");
        const reopen = header.getByRole("button", { name: "เปิดเมนูด้านข้าง" });
        const startWidth = (await carousel.boundingBox())!.width;
        await fold.click();
        await expect(menu).toBeHidden();
        await expect(reopen).toHaveAttribute("aria-expanded", "false");
        const topMenu = header.getByRole("navigation", { name: "เมนูแนวนอน" });
        await expect(topMenu).toBeVisible();
        const brand = (await header.locator("[data-brand-row]").boundingBox())!;
        expect((await topMenu.boundingBox())!.y - (brand.y + brand.height)).toBeLessThan(12);
        await expect(header.getByRole("link", { name: "ตรวจสอบคำสั่งซื้อ" })).toHaveAttribute("href", "/orders");
        await expect(header.getByRole("link", { name: "รายการโปรด" })).toHaveCount(0);
        await header.getByRole("button", { name: "บริการอื่น ๆ" }).click();
        await expect(page.getByRole("dialog", { name: "บริการอื่น ๆ" }).getByRole("link", { name: "สินค้าขายดี" }))
            .toHaveAttribute("href", "/products?sort=popular");
        await page.keyboard.press("Escape");
        expect((await carousel.boundingBox())!.width).toBeGreaterThan(startWidth);
        await page.reload();
        await expect(reopen).toBeVisible();
        const search = page.getByRole("searchbox", { name: "ค้นหาสินค้า" });
        await expect(search).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: "../test-results/showcase-collapsed.png" });
        await search.fill("Netflix");
        await search.press("Enter");
        await expect(page).toHaveURL(/\/products\?q=Netflix/);
        await page.goto("/");
        await reopen.click();
        await expect(fold).toHaveAttribute("aria-expanded", "true");
        await expect(menu).toBeVisible();
        await expect(search).toBeHidden();
        for (const width of [390, 320]) {
            await page.setViewportSize({ width, height: 900 });
            await expect(carousel).toBeVisible();
            await expect(next).toBeHidden();
            // ตอนย่อหน้าต่างจากคอมเป็นมือถือ หัวเว็บกว้างเกิน 5px อยู่ 1 เฟรมแล้วเข้าที่เอง → รอให้นิ่งก่อนวัด (ถ้าล้นค้างจริงยังไม่ผ่าน)
            await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            await page.screenshot({ path: `../test-results/showcase-${width}.png` });
        }
        await page.setViewportSize({ width: 390, height: 1450 });
        await page.screenshot({ path: "../test-results/showcase-mobile.png" });
        const toggle = home.locator("summary");
        await toggle.click();
        await expect(menu.getByRole("link", { name: "แอปพรีเมียม" })).toBeVisible();
        await toggle.click();
        await carousel.getByLabel("ไปแบนเนอร์ที่ 3").click();
        await expect(carousel.getByLabel("ไปแบนเนอร์ที่ 3")).toHaveAttribute("aria-current", "true");
        await netflix.click();
        await expect(page).toHaveURL(/\/products\/netflix$/);
        await api(request, token, "PUT", path, { template: "showcase", background: "#211423", card: "purchase", blocks: ["apps"] });
        await page.setViewportSize({ width: 1280, height: 1200 });
        await page.goto("/");
        await expect(home).toHaveCSS("background-color", "rgb(33, 20, 35)");
        await expect(home.getByRole("navigation", { name: "เมนูหมวด" })).toHaveCount(0);
        // หลายราคา = "เริ่ม" + ราคาต่ำสุด (product-card.tsx ไม่โชว์ช่วงราคาแล้ว กันล้นบนการ์ดแคบ)
        await expect(netflix).toContainText(`เริ่ม${formatTHB(Math.min(...prices))}`);
        const total = variants.reduce((sum, variant) => sum + variant.available, 0);
        await expect(netflix).toContainText(`เหลือทั้งหมด ${total} ชิ้น`);
        await page.screenshot({ path: "../test-results/showcase-dark.png" });
    } finally {
        for (const id of products) {
            await request.delete(`http://localhost:${FLOW.api}/api/v1/admin/products/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
        }
        for (const id of created) {
            await request.delete(`http://localhost:${FLOW.api}/api/v1/admin/r/banners/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
        }
        await api(request, token, "PUT", path, previous.template ? previous : { template: "original" });
    }
});
