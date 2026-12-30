import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, createStockedProduct, loginUi, signUp, uniq } from "./helpers";

test("staff can preview, customize, publish and restore a storefront template", async ({ page, request, browser }) => {
    const path = "/admin/settings/home_design";
    const token = await adminToken(request);
    const channelPath = "/admin/settings/channels";
    const channels = await api<Record<string, unknown>>(request, token, "GET", channelPath);
    const original = await api<Record<string, unknown>>(request, token, "GET", path);
    const customerContext = await browser.newContext();
    const customer = await customerContext.newPage();
    try {
        await api(request, token, "PUT", path, { template: "original" });
        await api(request, token, "PUT", channelPath, {
            ...channels,
            home: "shop",
            shop: true,
            games: false,
            fonts: false,
        });
        await createStockedProduct(request, token);
        const unsigned = await customer.goto("/home-design-preview?design=%7B%22template%22%3A%22rose%22%7D");
        expect(unsigned?.url()).toMatch(/\/login/);
        const customerId = uniq();
        const shopper = await signUp(
            request,
            `design-${customerId}@e2e.local`,
            "shopper-pass-1234",
            `design${customerId}`,
        );
        const endpoint = `http://localhost:${FLOW.api}/api/v1${path}`;
        const denied = await request.put(endpoint, {
            headers: { Authorization: `Bearer ${shopper.token}` },
            data: { template: "rose" },
        });
        expect(denied.status()).toBe(403);
        const invalid = await request.put(endpoint, {
            headers: { Authorization: `Bearer ${token}` },
            data: { template: "unknown" },
        });
        expect(invalid.status()).toBeGreaterThanOrEqual(400);
        expect(invalid.status()).toBeLessThan(500);

        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/settings/store");
        await page
            .getByRole("link", { name: /รูปแบบหน้าแรก/ })
            .first()
            .click();
        await expect(page).toHaveURL(new RegExp(path));
        const frame = page.frameLocator('iframe[title="ตัวอย่างหน้าร้าน"]');
        const openPreview = page.getByRole("button", { name: "ดูพรีวิวหน้าร้าน" });
        const closePreview = page.getByRole("button", { name: "ปิด", exact: true });
        const choose = (name: string) => page.locator("label").getByText(name, { exact: true }).click();
        const examples = page.locator('img[src*="-sample.webp"]');
        await expect(examples).toHaveCount(13);
        for (const image of await examples.all()) {
            await image.scrollIntoViewIfNeeded();
            await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
        }
        await page.setViewportSize({ width: 390, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
        await page.setViewportSize({ width: 1280, height: 900 });
        await openPreview.click();
        const bannerBefore = await frame.locator("#main h1").first().textContent();
        await closePreview.click();
        await choose("ม่วงละมุน");
        await openPreview.click();
        const previewTemplate = page.getByLabel("เทมเพลตในพรีวิว");
        await previewTemplate.selectOption("showcase");
        await expect(page.getByRole("dialog")).toHaveAccessibleName("พรีวิว พาสเทลแบนเนอร์ใหญ่");
        const showcase = frame.locator('[data-home-template="showcase"]');
        await expect(showcase.getByRole("region", { name: "แบนเนอร์หลัก" })).toBeVisible();
        await expect(showcase.getByRole("heading", { name: "สินค้าแนะนำ" })).toBeVisible();
        await expect(showcase.getByRole("tab", { name: /เติมเกม|ฟอนต์/ })).toHaveCount(0);
        await expect(showcase.getByRole("navigation", { name: "เมนูหมวด" })).toBeVisible();
        await showcase.getByRole("button", { name: "พับเมนู" }).click();
        const topBar = frame.locator("#store-header-menu");
        await expect(topBar.getByRole("navigation", { name: "เมนูแนวนอน" })).toBeVisible();
        await topBar.getByRole("button", { name: "เปิดเมนูด้านข้าง" }).click();
        await expect(showcase.getByRole("navigation", { name: "เมนูหมวด" })).toBeVisible();
        for (const [name, template] of [
            ["ม่วงละมุน", "lavender"],
            ["มิ้นต์–ลาเวนเดอร์", "mint"],
            ["ชมพูเข้ม", "berry"],
            ["ชมพูโรส", "rose"],
            ["กล่องของขวัญชมพู", "giftbox"],
            ["เบนโตะพาสเทล", "bento"],
            ["มินต์มิลค์", "picks"],
            ["ม่วงเวทีสามภาพ", "stage"],
            ["ดิจิทัลสโตร์", "digital"],
            ["พาสเทลเมนูข้าง", "pastel-sidebar"],
        ]) {
            await previewTemplate.selectOption(template!);
            await expect(page.getByRole("dialog")).toHaveAccessibleName(`พรีวิว ${name}`);
            await expect(frame.locator(`[data-home-template="${template}"]`)).toBeVisible();
            await expect(frame.locator("#main h1").first()).toHaveText(bannerBefore!);
            // ภาพบนแบนเนอร์มาจาก public/home-art (ภาพประจำเทมเพลตใน lib/home-design.ts look.art)
            const artwork = frame.locator(`[data-home-template="${template}"] [data-hero] img[src*="home-art"]`).first();
            await expect(artwork).toBeVisible();
            await expect.poll(() => artwork.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
        }

        await page.getByRole("button", { name: "มือถือ", exact: true }).click();
        await expect(frame.getByText("หมวดสินค้า", { exact: true }).last()).toBeVisible();
        expect(await frame.locator("html").evaluate((html) => html.clientWidth)).toBeLessThanOrEqual(390);
        // มือถือ: ข้อความอยู่บน ภาพอยู่ล่าง และหน้าไม่ล้นจอทุกแบบ
        for (const template of ["mint", "rose", "giftbox", "bento", "picks", "stage", "digital"]) {
            await previewTemplate.selectOption(template);
            const hero = frame.locator(`[data-home-template="${template}"] [data-hero]`);
            const image = hero.locator('img[src*="home-art"]:visible').first();
            await expect(image).toBeVisible();
            const button = await hero.getByRole("link").first().boundingBox();
            expect((await image.boundingBox())!.y).toBeGreaterThan(button!.y);
            expect(await frame.locator("html").evaluate((html) => html.scrollWidth - html.clientWidth)).toBeLessThanOrEqual(0);
        }
        await previewTemplate.selectOption("pastel-sidebar");
        await closePreview.click();
        await page.getByLabel("ฟอนต์ไทย").selectOption("kanit");
        await page.getByLabel("พื้นหลัง").fill("#f8f0ff");
        await page.getByRole("checkbox", { name: "เมนูลัด" }).uncheck();
        await page.getByRole("button", { name: "เลื่อนแอปพรีเมียมขึ้น" }).click();
        await choose("ชมพูโรส");
        await choose("พาสเทลเมนูข้าง");
        await expect(page.getByLabel("ฟอนต์ไทย")).toHaveValue("kanit");
        // วางหมวดของร้านเป็นชั้นสินค้า + เลือกปุ่มเมนูหมวดเอง + เลือกภาพและแบนเนอร์ตัวอย่าง (home-blocks-fields.tsx)
        const shopCategory = page.getByRole("checkbox", { name: /^หมวด / }).first();
        await shopCategory.check();
        await page.getByRole("checkbox", { name: "ปุ่ม แอปพรีเมียม", exact: true }).uncheck();
        await page.getByRole("radio", { name: "แบนเนอร์ตัวอย่างเสมอ" }).check();
        await page.getByText("จิ้งจอกสวมมงกุฎ", { exact: true }).click();
        await openPreview.click();
        await page.getByRole("button", { name: "มือถือ", exact: true }).click();
        await expect(frame.locator('[data-home-font="kanit"]')).toBeVisible();
        await expect(frame.locator('[data-home-font="kanit"]')).toHaveCSS("background-color", "rgb(248, 240, 255)");
        await expect(frame.getByRole("navigation", { name: "เมนูลัด" })).toHaveCount(0);
        await expect(frame.locator("#home-games, #home-fonts")).toHaveCount(0);
        expect(
            await frame.locator("#home-apps").evaluate((shelf) => {
                const menu = shelf.closest("[data-home-template]")?.querySelector("details");
                return Boolean(menu && shelf.compareDocumentPosition(menu) & Node.DOCUMENT_POSITION_FOLLOWING);
            }),
        ).toBe(true);
        await closePreview.click();

        await customer.goto("/");
        await expect(customer.locator("[data-home-template]")).toHaveCount(0);
        await page.getByRole("button", { name: "เผยแพร่", exact: true }).click();
        await expect(page.getByText("เผยแพร่รูปแบบหน้าแรกแล้ว")).toBeVisible();
        await customer.reload();
        await expect(customer.locator('[data-home-template="pastel-sidebar"][data-home-font="kanit"]')).toBeVisible();
        // แบนเนอร์ตัวอย่างใช้ภาพที่เลือก และทุกลิงก์ในหน้าแรกเปิดได้จริง (ไม่มี 404)
        await expect(customer.locator('[data-hero] img[src*="foxcrown"]').first()).toBeVisible();
        const links = await customer.locator("[data-home-template] a[href^='/']").evaluateAll((items) => [
            ...new Set(items.map((item) => item.getAttribute("href")!.split("#")[0]!)),
        ]);
        expect(links.some((href) => href.startsWith("/products?category="))).toBe(true);
        for (const href of links) expect((await customer.request.get(href)).status(), href).toBeLessThan(400);
        await customer.locator('#home-apps a[href^="/products/"]').first().click();
        await expect(customer).toHaveURL(/\/products\/[^/]+$/);

        await api(request, token, "PUT", channelPath, { ...channels, home: "games", shop: true, games: true });
        await customer.goto("/");
        await expect(customer).toHaveURL(/\/games$/);
        await api(request, token, "PUT", channelPath, { ...channels, home: "shop", shop: true, games: false });

        await choose("หน้าแรกแบบเดิม");
        await page.getByRole("button", { name: "เผยแพร่", exact: true }).click();
        await expect(page.getByText("เผยแพร่รูปแบบหน้าแรกแล้ว")).toBeVisible();
        await customer.goto("/");
        await expect(customer.locator("[data-home-template]")).toHaveCount(0);
    } finally {
        await api(request, token, "PUT", path, original.template ? original : { template: "original" });
        await api(request, token, "PUT", channelPath, channels);
        await customerContext.close();
    }
});
