import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";

/**
 * ตัวช่วยของ e2e ครบวงจร (e2e-flow/*.spec.ts)
 *   เตรียมข้อมูลผ่าน API ตรง (เร็วและคงที่กว่าคลิกหน้าเว็บ): ล็อกอินแอดมิน · สร้างสินค้า + สต๊อก · ตั้งยอดเงินลูกค้า
 *   ส่วนที่ลูกค้า/แอดมินทำจริง (สมัคร ใส่ตะกร้า จ่าย อนุมัติ) คลิกผ่านหน้าเว็บในไฟล์เทสต์
 *   API = varinzxify-api พอร์ต FLOW.api (ดู playwright.flow.config.ts)
 */
const API = `http://localhost:${FLOW.api}`;
const AUTH = `${API}/local-supabase/auth/v1`;

/** ตัวเลขสุ่มสั้น ๆ สำหรับชื่อที่ห้ามซ้ำ (slug ชื่อผู้ใช้ อีเมล) */
export const uniq = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

/** ล็อกอินผ่าน Supabase จำลอง → access token (ใช้เรียก API แทนผู้ใช้) */
export async function signIn(request: APIRequestContext, email: string, password: string) {
    const res = await request.post(`${AUTH}/token?grant_type=password`, {
        headers: { apikey: "local-anon" },
        data: { email, password },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
    return ((await res.json()) as { access_token: string }).access_token;
}

/** สมัครสมาชิกผ่าน API (ใช้เมื่อเทสต์ไม่ได้ทดสอบหน้าสมัคร) → { id, token } */
export async function signUp(request: APIRequestContext, email: string, password: string, username: string) {
    const res = await request.post(`${AUTH}/signup`, {
        headers: { apikey: "local-anon" },
        data: { email, password, data: { display_name: username, username } },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
    const body = (await res.json()) as { access_token: string; user: { id: string } };
    return { id: body.user.id, token: body.access_token };
}

/** เรียก API /api/v1 ด้วย token แล้วคืน data (ไม่สำเร็จ = เทสต์ล้มพร้อมข้อความจาก API) */
export async function api<T>(
    request: APIRequestContext,
    token: string,
    method: "GET" | "POST" | "PUT" | "PATCH",
    path: string,
    data?: unknown,
): Promise<T> {
    const res = await request.fetch(`${API}/api/v1${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        data,
    });
    expect(res.ok(), `${method} ${path} → ${res.status()} ${await res.text()}`).toBeTruthy();
    return ((await res.json()) as { data: T }).data;
}

export const adminToken = (request: APIRequestContext) => signIn(request, FLOW.adminEmail, FLOW.adminPassword);

/**
 * สร้างสินค้าเปิดขาย 1 แพ็กเกจ (ส่งจากสต๊อกอัตโนมัติ) + นำเข้าสต๊อก
 * → { slug, name, variant, secrets } ใช้ตรวจว่าลูกค้าได้ของจริง
 */
export async function createStockedProduct(
    request: APIRequestContext,
    token: string,
    priceSatang = 4900,
    warrantyDays = 30,
    /** ต้นทุน: ไม่ใส่ = ระบบไม่รู้กำไร คูปองจะไม่ลดให้ */
    costSatang: number | null = null,
) {
    const id = uniq();
    const slug = `e2e-${id}`;
    const name = `สินค้าทดสอบ ${id}`;
    const variant = "แพ็กเกจทดสอบ 30 วัน";
    const [category] = await api<{ id: string }[]>(request, token, "GET", "/categories");
    await api(request, token, "POST", "/admin/products", {
        category_id: category!.id,
        slug,
        name,
        status: "active",
        variants: [
            // มีประกัน (ค่าเริ่มต้น 30 วัน) → เคลมได้ · 0 = ไม่มีประกัน ไม่ขึ้นในหน้า /support
            {
                code: "e2e",
                name: variant,
                sale_price_satang: priceSatang,
                cost_price_satang: costSatang,
                delivery_mode: "inventory",
                warranty_days: warrantyDays,
            },
        ],
    });
    const product = await api<{ variants: { id: string }[] }>(request, token, "GET", `/products/${slug}`);
    const secrets = [`E2E-CODE-${id}-1`, `E2E-CODE-${id}-2`];
    await api(request, token, "POST", "/admin/inventory", {
        variant_id: product.variants[0]!.id,
        rows: secrets.map((secret) => ({ secret })),
    });
    return { slug, name, variant, secrets };
}

/**
 * ซ่อนป๊อปอัป "ประกาศจากร้าน" ก่อนเปิดหน้า (เหมือนลูกค้ากด "ไม่แสดงอีก") → ป๊อปอัปไม่บังสินค้าตอนทดสอบ
 * ใช้ id ประกาศล่าสุดจาก api /storefront/content · ค่าที่ components StoreAnnouncement อ่าน = sessionStorage "vzx-ann-hide"
 */
export async function hideAnnouncement(page: Page, request: APIRequestContext, token: string) {
    const { announcements } = await api<{ announcements: { id: string }[] }>(request, token, "GET", "/storefront/content");
    if (announcements[0]) await page.addInitScript((id) => sessionStorage.setItem("vzx-ann-hide", id), announcements[0].id);
}

/** กรอกหน้าเข้าสู่ระบบ (/login) แล้วรอให้ออกจากหน้า login */
export async function loginUi(page: Page, identifier: string, password: string, next = "/account") {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    await page.getByLabel("อีเมลหรือชื่อผู้ใช้").fill(identifier);
    await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
    await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
    await expect(page).not.toHaveURL(/\/login/);
}

/** ใส่สินค้าลงตะกร้าจากหน้าสินค้า แล้วเปิดลิ้นชักตะกร้า → กดชำระเงิน (ไปหน้า /checkout) */
export async function addToCartAndCheckout(page: Page, product: { slug: string; name: string; variant: string }) {
    await page.goto(`/products/${product.slug}`);
    // เลือกแพ็กเกจด้วย radio (ชื่อแพ็กเกจยังโผล่ในแถบข่าววิ่ง live-ticker ด้วย)
    await page.getByRole("radio", { name: new RegExp(product.variant) }).check();
    await page.getByRole("button", { name: "ใส่ตะกร้า" }).click();
    await expect(page.getByText("ใส่ตะกร้าแล้ว")).toBeVisible();
    await page.reload(); // ตัวเลขบนไอคอนตะกร้ามาจากเซิร์ฟเวอร์
    await page.getByRole("button", { name: /ตะกร้าสินค้า 1 ชิ้น/ }).first().click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText(product.name)).toBeVisible();
    await drawer.getByRole("link", { name: "ชำระเงิน" }).click();
    await expect(page).toHaveURL(/\/checkout/);
}

/** PNG 1×1 ใช้เป็นสลิปทดสอบ (ระบบตรวจสลิป = none → เข้าคิวให้แอดมินตรวจ) */
export const tinyPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
);
