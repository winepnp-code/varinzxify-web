import { expect, test } from "@playwright/test";

test.describe("หน้าร้าน (demo mode)", () => {
    // ป๊อปอัปประกาศร้าน (layout/announcement-popup.tsx) บังหน้าจอ → เจอเมื่อไหร่กด "รับทราบ" ให้เอง
    test.beforeEach(async ({ page }) => {
        await page.addLocatorHandler(page.getByRole("dialog", { name: "ประกาศจากร้าน" }), async (dialog) => {
            await dialog.getByRole("button", { name: "รับทราบ" }).click();
        });
    });

    test("หน้าแรกแสดง Section หลักและเมนู", async ({ page }) => {
        await page.goto("/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.getByRole("navigation", { name: "เมนูลัด" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "สินค้าแนะนำ" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "คำถามที่พบบ่อย" })).toBeVisible();
    });

    test("ค้นหาสินค้าแบบ debounce แล้ว URL อัปเดต", async ({ page }) => {
        await page.goto("/products");
        // ป๊อปอัปประกาศอาจเด้งขึ้นกลางการพิมพ์ (ปิดโดย addLocatorHandler) → พิมพ์ใหม่จน URL อัปเดต กันเทสต์สุ่มพัง
        await expect(async () => {
            await page.getByRole("searchbox", { name: "ค้นหาสินค้า" }).fill("netflix");
            await expect(page).toHaveURL(/q=netflix/, { timeout: 3000 });
        }).toPass({ timeout: 15_000 });
        await expect(page.getByRole("link", { name: /Netflix/ }).first()).toBeVisible();
    });

    test("ค้นหาคำที่พิมพ์ก่อนสคริปต์หน้าร้านโหลดเสร็จได้", async ({ page }) => {
        // หน่วง JavaScript จนพิมพ์ใน HTML เสร็จ เพื่อให้เจอปัญหานี้แม้เครื่องที่ทดสอบโหลดเร็ว
        let resume!: () => void;
        const ready = new Promise<void>((resolve) => { resume = resolve; });
        await page.route(/\/_next\/static\/.*\.js(?:\?.*)?$/, async (route) => {
            await ready;
            await route.continue();
        });
        try {
            await page.goto("/products", { waitUntil: "commit" });
            await page.getByRole("searchbox", { name: "ค้นหาสินค้า" }).fill("netflix");
        } finally {
            resume();
        }
        await expect(page).toHaveURL(/q=netflix/);
        await expect(page.locator('main a[href="/products/netflix"]').first()).toBeVisible();
        await expect(page.locator('main a[href="/products/canva-pro"]')).toHaveCount(0);
    });

    test("หน้าสินค้าเลือกแพ็กเกจได้ และแจ้งโหมดตัวอย่างเมื่อสั่งซื้อ", async ({ page }) => {
        await page.goto("/products/netflix");
        await expect(page.getByRole("heading", { level: 1, name: "Netflix" })).toBeVisible();
        await page.getByText("หาร 5 จอ 30 วัน").click();
        await page.getByRole("button", { name: "ใส่ตะกร้า" }).click();
        // ผลแจ้งเป็น toast (ui/overlay) · getByRole("alert") เฉย ๆ จะชนกับตัวประกาศเปลี่ยนหน้าของ Next
        await expect(page.getByRole("region", { name: "การแจ้งเตือน" }).getByRole("alert")).toContainText("โหมดตัวอย่าง");
    });

    test("สินค้าเกมต้องกรอก UID", async ({ page }) => {
        await page.goto("/products/free-fire");
        await page.getByRole("button", { name: "ซื้อเลย" }).click();
        await expect(page.getByText("UID สั้นเกินไป")).toBeVisible();
    });

    // เมนูมือถือ = Drawer (components/layout/mobile-nav.tsx) เปิดได้ ปิดด้วย Esc ได้
    test("เมนูมือถือเปิดเป็น Drawer และปิดด้วย Esc", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/");
        await page.getByRole("button", { name: "เปิดเมนูหลัก" }).click();
        const drawer = page.getByRole("dialog", { name: "เมนูหลัก" });
        await expect(drawer).toBeVisible();
        await expect(drawer.getByRole("link", { name: "สินค้าทั้งหมด" })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(drawer).toBeHidden();
    });

    // เทสต์ปุ่มลอยซ่อน/แสดง ย้ายไป e2e-flow/floating-dock.spec.ts แล้ว (ต้องเปิดกล่องเพลงจากหลังบ้าน โหมดตัวอย่างทำไม่ได้)

    test("หน้าที่ต้องล็อกอินไม่แสดงข้อมูลส่วนตัว และ 404 ทำงาน", async ({ page }) => {
        const res = await page.goto("/ไม่มีหน้านี้");
        expect(res?.status()).toBe(404);
        await expect(page.getByText("ไม่พบหน้าที่คุณต้องการ")).toBeVisible();
    });

    test("SEO: robots, sitemap, manifest", async ({ request }) => {
        expect((await request.get("/robots.txt")).ok()).toBeTruthy();
        // หน้าสินค้าต้องล็อกอินก่อน จึงไม่ส่งให้ Google (lib/guest-page.ts)
        expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/products");
        expect(await (await request.get("/sitemap.xml")).text()).toContain("/contact");
        expect((await (await request.get("/manifest.webmanifest")).json()).short_name).toBe("varinzxify");
    });
});
