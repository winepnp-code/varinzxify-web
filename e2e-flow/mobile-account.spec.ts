import { type APIRequestContext, expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

const mobileNav = "เมนูมือถือ";
const openAccount = "เปิดเมนูบัญชี";
const signOut = "ออกจากระบบ";

/**
 * เทสต์ที่ตรวจแถบล่างแบบเดิม (กระเป๋า/หมวดหมู่) ต้องใช้หน้าแรกแบบ original
 * เพราะค่าเริ่มต้นเป็น market ซึ่งใช้แถบล่าง 4 ปุ่ม (mobile-bottom-nav.tsx) → คืนค่าเดิมหลังจบ
 */
async function useClassicBottomNav(request: APIRequestContext) {
    const token = await adminToken(request);
    const path = "/admin/settings/home_design";
    const design = await api<Record<string, unknown>>(request, token, "GET", path);
    await api(request, token, "PUT", path, { template: "original" });
    return () => api(request, token, "PUT", path, design.template ? design : { template: "market" });
}

test.beforeEach(async ({ page, request }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    // จำประกาศว่าแสดงแล้วเพื่อวัดการคืนโฟกัสของแผงบัญชีโดยไม่มี Modal อื่นเปิดแทรก
    const response = await request.get(`http://localhost:${FLOW.api}/api/v1/storefront/content`);
    const { data } = (await response.json()) as { data: { announcements: { id: string }[] } };
    const announcement = data.announcements[0]?.id;
    if (announcement) await page.addInitScript((id) => sessionStorage.setItem("vzx-ann-hide", id), announcement);
});

test("opens the account sheet from storefront and signs out from every mobile entry", async ({ page, request }) => {
    const id = uniq();
    const email = `mobile-${id}@e2e.local`;
    const password = "mobile-shopper-1234";
    await signUp(request, email, password, `mobile${id}`);
    const restore = await useClassicBottomNav(request);

    const header = page.getByRole("banner");
    const bottom = page.getByRole("navigation", { name: mobileNav });
    const accountMenu = page.getByRole("navigation", { name: "รายการบัญชี" });

    for (const entry of ["header", "bottom", "account"]) {
        await loginUi(page, email, password, entry === "account" ? "/account" : "/");
        await expect(header.getByRole("link", { name: /^กระเป๋าเงิน/ })).toBeInViewport({ ratio: 1 });
        const walletTab = bottom.getByRole("link", { name: "กระเป๋า", exact: true });
        await expect(walletTab).toBeInViewport({ ratio: 1 });
        if (entry === "header") {
            await walletTab.click();
            await expect(page).toHaveURL(/\/account\/wallet$/);
            await expect(walletTab).toHaveAttribute("aria-current", "page");
            await page.goto("/");
        }

        if (entry === "account") {
            await expect(page.getByRole("button", { name: signOut })).toBeVisible();
            await page.getByRole("button", { name: signOut }).click();
        } else {
            const trigger = (entry === "header" ? header : bottom).getByRole("button", { name: openAccount });
            // ปุ่มอยู่ในหน้าจอแม้ชื่อร้านและไอคอนเต็มแถวที่ 320px
            await expect(trigger).toBeInViewport({ ratio: 1 });
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
            await trigger.click();
            await expect(accountMenu.getByRole("link", { name: "ข้อมูลส่วนตัว" })).toBeVisible();
            const logout = page.getByRole("dialog").getByRole("button", { name: signOut });
            await expect(logout).toBeInViewport({ ratio: 1 });
            await page.keyboard.press("Escape");
            await expect(accountMenu).toBeHidden();
            await expect(trigger).toBeFocused();
            await trigger.click();
            await logout.click();
        }
        await expect(page).toHaveURL(/\/$/);
        await expect(header.getByRole("link", { name: "เข้าสู่ระบบ" })).toBeVisible();
        await expect(bottom.locator('a[href="/account/wallet"]')).toHaveCount(0);
        await page.goto("/account");
        await expect(page).toHaveURL(/\/login\?next=/);
    }
    await restore();
});

test("search and mobile shortcuts follow the active sales channels", async ({ page, request }) => {
    const token = await adminToken(request);
    const channelPath = "/admin/settings/channels";
    const channels = await api<Record<string, unknown>>(request, token, "GET", channelPath);
    const restore = await useClassicBottomNav(request);
    const allOff = { shop: false, topup: false, games: false, fonts: false, mobile: false, cards: false };
    const header = page.getByRole("banner");
    const bottom = page.getByRole("navigation", { name: mobileNav });
    // หมวดหมู่อยู่ในแผง "บริการ" ของแถบล่าง (service-menu.tsx ← storeShortcuts ใน lib/channels.ts) ไม่ใช่ปุ่มบนแถบโดยตรง
    const categoriesLinks = async () => {
        await bottom.getByRole("button", { name: "บริการ" }).click();
        const sheet = page.getByRole("dialog", { name: "เลือกบริการ" });
        await expect(sheet).toBeVisible();
        const count = await sheet.locator('a[href="/categories"]').count();
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
        return count;
    };

    try {
        for (const [key, path] of [
            ["shop", "/products"],
            ["games", "/games"],
            ["fonts", "/fonts"],
            ["mobile", "/mobile"],
            ["cards", "/cards"],
        ]) {
            await api(request, token, "PUT", channelPath, { ...allOff, home: key, [key!]: true });
            await page.goto("/contact");
            expect(await categoriesLinks()).toBe(key === "shop" ? 1 : 0);
            const search = header.getByRole("link", { name: /^ค้นหา/ });
            await expect(search).toHaveAttribute("href", `${path}?focus=search`);
            await search.click();
            await expect(page).toHaveURL(new RegExp(`${path}\\?focus=search$`));
            await expect(page.locator("#catalog-search")).toBeFocused();
            if (key === "fonts") {
                // แตะค้นหาซ้ำในหน้าร้านฟอนต์ ต้องกลับมาพิมพ์ต่อได้โดยไม่ล้างคำที่กรอก
                const input = page.getByRole("searchbox", { name: "ค้นหาฟอนต์" });
                await input.fill("ตัวอย่าง");
                await search.click();
                await expect(input).toBeFocused();
                await expect(input).toHaveValue("ตัวอย่าง");
            }
        }

        await api(request, token, "PUT", channelPath, { ...allOff, home: "topup", topup: true });
        await page.goto("/contact");
        await expect(header.getByRole("link", { name: "เติมเงิน" })).toHaveAttribute("href", "/topup");
        expect(await categoriesLinks()).toBe(0);
    } finally {
        await api(request, token, "PUT", channelPath, channels);
        await restore();
    }
});

test("keeps account access across presets and when optional navigation is hidden", async ({ page, request }) => {
    const token = await adminToken(request);
    const designPath = "/admin/settings/home_design";
    const featuresPath = "/admin/settings/features";
    const design = await api<Record<string, unknown>>(request, token, "GET", designPath);
    const features = await api<Record<string, unknown>>(request, token, "GET", featuresPath);
    const sections = await api<{ key: string; enabled: boolean; sort: number }[]>(
        request,
        token,
        "GET",
        "/storefront/sections",
    );
    const id = uniq();
    const email = `presets-${id}@e2e.local`;
    const password = "preset-shopper-1234";
    await signUp(request, email, password, `presets${id}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await loginUi(page, email, password, "/");

    try {
        for (const template of ["market", "lavender", "mint", "berry", "rose", "pastel-sidebar"]) {
            await api(request, token, "PUT", designPath, { template });
            await page.goto("/");
            await expect(page.locator(`[data-home-template="${template}"]`)).toBeVisible();
            await page.getByRole("banner").getByRole("button", { name: openAccount }).click();
            await expect(page.getByRole("dialog").getByRole("button", { name: signOut })).toBeInViewport({ ratio: 1 });
            await page.keyboard.press("Escape");
        }

        await api(
            request,
            token,
            "PUT",
            "/admin/sections",
            sections.map((section) => ({
                ...section,
                enabled: section.key === "mobile_nav" ? false : section.enabled,
            })),
        );
        await page.setViewportSize({ width: 320, height: 700 });
        await page.goto("/");
        await expect(page.getByRole("banner").getByRole("link", { name: /^กระเป๋าเงิน/ })).toBeInViewport({ ratio: 1 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
        await api(request, token, "PUT", "/admin/sections", sections);
        await api(request, token, "PUT", featuresPath, {
            ...features,
            wallet: false,
            favorites: false,
            rewards: false,
        });
        await page.goto("/account");
        await page.getByRole("banner").getByRole("button", { name: openAccount }).click();
        const menu = page.getByRole("navigation", { name: "รายการบัญชี" });
        await expect(menu.getByRole("link", { name: "ข้อมูลส่วนตัว" })).toBeVisible();
        await expect(
            menu.locator('a[href="/account/wallet"], a[href="/account/favorites"], a[href="/account/stars"]'),
        ).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("navigation", { name: mobileNav }).locator('a[href="/rewards"]')).toHaveCount(0);
        await expect(page.locator('header a[href="/account/wallet"], nav.fixed a[href="/account/wallet"]')).toHaveCount(
            0,
        );

        await api(
            request,
            token,
            "PUT",
            "/admin/sections",
            sections.map((section) => ({
                ...section,
                enabled: ["header", "mobile_nav"].includes(section.key) ? false : section.enabled,
            })),
        );
        await page.goto("/");
        await expect(page.getByRole("banner")).toHaveCount(0);
        await expect(page.getByRole("navigation", { name: mobileNav })).toHaveCount(0);
        await page.getByRole("button", { name: openAccount }).click();
        await expect(page.getByRole("dialog").getByRole("button", { name: signOut })).toBeInViewport({ ratio: 1 });
        await page.keyboard.press("Escape");

        await page.setViewportSize({ width: 1366, height: 768 });
        await page.getByRole("button", { name: openAccount }).click();
        await expect(
            page.getByRole("dialog", { name: "เมนูบัญชี" }).getByRole("button", { name: signOut }),
        ).toBeInViewport({ ratio: 1 });
    } finally {
        await api(request, token, "PUT", "/admin/sections", sections);
        await api(request, token, "PUT", featuresPath, features);
        await api(request, token, "PUT", designPath, design.template ? design : { template: "original" });
    }
});
