import { type APIRequestContext, expect, test } from "@playwright/test";

import { guestPath, sitePath } from "@/lib/guest-page";

import { ALICE_NAME, ALICE_PRICE, API_PORT, CART_ITEM } from "./fake-api";

const PAGES = ["/", "/games", "/products/netflix"];
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const token = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: "00000000-0000-4000-8000-000000000001", exp, role: "authenticated" })}.${b64("x")}`;
const session = { access_token: token, refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: exp, user: { id: "1" } };
const ALICE = `sb-127-auth-token=base64-${b64(session)}`;
const CART = "vzx_cart=somebody-elses-cart";
const SECRETS = /PRIVATE-|฿43\.21|987,?654|98765400/;
/** ข้อมูลส่วนตัวชิ้นแรกที่เจอในหน้า (null = ไม่มี) */
const leaked = (body: string) => body.match(SECRETS)?.[0] ?? null;

async function open(request: APIRequestContext, path: string, cookie = "", headers: Record<string, string> = {}) {
    const get = (url: string) =>
        request.get(url, { headers: { ...headers, ...(cookie && { cookie }) }, maxRedirects: 0 });
    let res = await get(path);
    // คำขอ RSC ถูกส่งต่อ 1 ครั้งเพื่อเติม ?_rsc= · ตามเอง เพราะ Playwright ตัดคุกกี้ออกตอนส่งต่อ
    if (headers.rsc && res.status() === 307) res = await get(res.headers().location!);
    return { body: await res.text(), headers: res.headers(), status: res.status() };
}
const calls = async (request: APIRequestContext) =>
    (await (await request.get(`http://127.0.0.1:${API_PORT}/__log`)).json()) as { path: string; personal: boolean }[];

// ต้องรันตามลำดับ: สมาชิกเปิดก่อนตอนยังไม่มีหน้าเก็บไว้ แล้วคนอื่นเปิดต่อ
test("ข้อมูลสมาชิก ตะกร้า และราคาตัวแทนไม่หลุดไปหน้าที่เก็บไว้", async ({ request }) => {
    for (const path of PAGES) {
        await test.step(path, async () => {
            // 1. สมาชิกเปิดก่อน: ได้หน้าของตัวเอง และห้ามเก็บ
            const alice = await open(request, path, ALICE);
            expect(alice.status).toBe(200);
            expect(alice.body.includes(ALICE_NAME)).toBe(true);
            if (path === "/") expect(alice.body.includes(ALICE_PRICE)).toBe(true);
            expect(alice.headers["cache-control"]).toContain("no-store");

            // 2. คนที่มีตะกร้าแต่ไม่ล็อกอิน: เห็นตะกร้าตัวเอง และห้ามเก็บ
            const shopper = await open(request, path, CART);
            expect(shopper.body.includes(CART_ITEM)).toBe(true);
            expect(shopper.body.includes(ALICE_NAME)).toBe(false);
            expect(shopper.headers["cache-control"]).toContain("no-store");

            // 3. ผู้เยี่ยมชม: ไม่มีข้อมูลใคร ไม่ตั้งคุกกี้ และเซิร์ฟเวอร์ไม่ได้แนบตัวตนใครไปถาม API เลย
            await calls(request);
            for (const state of ["MISS", "HIT"]) {
                const guest = await open(request, path);
                expect(guest.headers["x-nextjs-cache"]).toBe(state);
                expect(guest.headers["cache-control"]).toMatch(/s-maxage=\d+/);
                expect(guest.headers["set-cookie"]).toBeUndefined();
                expect(leaked(guest.body)).toBeNull();
            }
            const made = await calls(request);
            expect(made.length).toBeGreaterThan(0);
            expect(made.filter(({ personal }) => personal)).toEqual([]);

            // 4. มีหน้าที่เก็บไว้แล้ว สมาชิกและคนมีตะกร้ายังต้องได้หน้าของตัวเอง
            expect((await open(request, path, ALICE)).body).toContain(ALICE_NAME);
            expect((await open(request, path, CART)).body).toContain(CART_ITEM);
            // ข้อมูลตอนกดเปลี่ยนหน้าในเว็บ (RSC) ก็ต้องเหมือนกัน
            const guestData = await open(request, path, "", { rsc: "1" });
            expect(guestData.headers["content-type"]).toContain("text/x-component");
            expect(leaked(guestData.body)).toBeNull();
            const aliceData = await open(request, path, ALICE, { rsc: "1" });
            expect(aliceData.headers["content-type"]).toContain("text/x-component");
            expect(aliceData.headers["cache-control"]).toContain("no-store");
        });
    }
});

test("ที่อยู่ภายในเปิดตรงไม่ได้ และสมาชิกไม่ถูกส่งเข้าไป", async ({ request }) => {
    for (const cookie of ["", ALICE]) {
        const direct = await open(request, "/guest/1/games", cookie);
        expect(direct.status).toBe(307);
        expect(direct.headers.location).toMatch(/\/games$/);
    }
});

test("เงื่อนไขว่าใครได้หน้าที่เก็บไว้", () => {
    const visit = { method: "GET", path: "/", query: [] as string[], cookies: [] as string[], authorization: false };
    expect(guestPath(visit)).toBe("/guest/1");
    expect(guestPath({ ...visit, path: "/games", query: ["utm_source", "fbclid"] })).toBe("/guest/1/games");
    expect(guestPath({ ...visit, cookies: ["_ga"] })).toBe("/guest/1");
    for (const change of [
        { method: "POST" }, { authorization: true }, { query: ["all"] }, { path: "/cart" }, { path: "/account" }, { path: "/checkout" },
        ...["vzx_cart", "vzx_session_only", "sb-x-auth-token", "sb-x-auth-token.0", "__Secure-sb-x", "__Host-vzx_cart"].map((name) => ({ cookies: [name] })),
    ]) expect(guestPath({ ...visit, ...change }), JSON.stringify(change)).toBeNull();
    expect(["/guest/1", "/guest/1/games", "/games", "/guests"].map(sitePath)).toEqual(["/", "/games", "/games", "/guests"]);
});

test("เปิดในเบราว์เซอร์: ไม่วาดใหม่ทั้งหน้า และได้ตะกร้าของตัวเองเมื่อเปลี่ยนสถานะ", async ({ page, context, baseURL }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(`${baseURL}/`);
    await page.goto("/games");
    await page.waitForLoadState("networkidle");
    // React error 418 = HTML ที่เก็บไว้ไม่ตรงกับเบราว์เซอร์ (เช่น อ่านที่อยู่ภายใน)
    expect(errors).toEqual([]);
    await expect(page).toHaveURL(`${baseURL}/games`);

    await context.addCookies([{ name: "vzx_cart", value: "mine", url: baseURL! }]);
    await page.reload();
    expect(await page.content()).toContain(CART_ITEM);
    await context.clearCookies();
    await page.reload();
    expect(await page.content()).not.toContain(CART_ITEM);
});
