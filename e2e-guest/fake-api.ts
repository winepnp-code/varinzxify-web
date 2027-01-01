import { createServer } from "node:http";

import { demoCategories, demoContent, demoProduct, demoProducts, demoReviews, demoSections, demoSettings } from "@/lib/demo";

/**
 * API จำลองของเทสต์ guest-cache.spec.ts (เปิดจาก playwright.guest.config.ts globalSetup)
 *   คำขอที่มี token ของ "อลิซ" (ตัวแทน) หรือตะกร้า → ตอบข้อมูลส่วนตัวที่มีคำว่า PRIVATE ให้เทสต์หาว่าหลุดไปหน้าไหน
 *   GET /__log = รายการคำขอ ว่าแต่ละครั้งแนบ token/ตะกร้ามาไหม
 */
export const API_PORT = 3202;
export const ALICE_NAME = "PRIVATE-ALICE";
export const CART_ITEM = "PRIVATE-CART-ITEM";
/** ราคาตัวแทนของอลิซ (ไม่มีสินค้าตัวอย่างชิ้นไหนราคานี้) */
export const ALICE_PRICE = "฿43.21";

const user = { id: "00000000-0000-4000-8000-000000000001", email: "alice@example.test", aud: "authenticated", role: "authenticated" };
const cart = {
    count: 1,
    subtotal_satang: 100,
    lines: [{
        id: "line-1", quantity: 1, player_uid: null, player_server: null, font_upgrade_from: null, upgrade_license_no: null,
        variant: {
            id: "v1", name: "1 เดือน", sale_price_satang: 100, active: true, delivery_mode: "auto",
            product: { name: CART_ITEM, slug: "private", status: "active", images: [] },
        },
    }],
};

export default function startFakeApi() {
    let log: { path: string; personal: boolean }[] = [];
    const server = createServer((req, res) => {
        const url = new URL(req.url ?? "/", `http://127.0.0.1:${API_PORT}`);
        const path = url.pathname.replace(/^\/api\/v1/, "");
        const send = (data: unknown, status = 200) => {
            res.writeHead(status, { "content-type": "application/json" });
            res.end(JSON.stringify(data));
        };
        if (path === "/__log") {
            send(log);
            log = [];
            return;
        }
        const member = Boolean(req.headers.authorization);
        if (path === "/auth/v1/user") return send(user);
        log.push({ path, personal: member || Boolean(req.headers["x-cart-token"]) });
        const denied = () => send({ error: { code: "unauthorized", message: "ต้องล็อกอิน" } }, 401);
        const routes: Record<string, () => void> = {
            "/storefront/settings": () => send({ data: demoSettings }),
            "/storefront/sections": () => send({ data: demoSections }),
            "/storefront/content": () => send({ data: demoContent }),
            "/storefront/activity": () => send({ data: [] }),
            "/storefront/stats": () => send({ data: { members: 1, products: 1, in_stock: 1, sold: 1 } }),
            "/storefront/home": () => send({
                data: { featured: demoProducts, bestSellers: demoProducts, newArrivals: demoProducts, specialOffers: demoProducts, clearance: demoProducts },
            }),
            "/products": () => send({ data: demoProducts }),
            "/categories": () => send({ data: demoCategories }),
            "/reviews": () => send({ data: demoReviews }),
            "/game-topup/games": () => send({
                data: { live: true, items: [{ company_id: "TEST", slug: "test", name: "เกมทดสอบ", image: null, from_satang: 1000, packages: 1 }] },
            }),
            "/cart": () => send({ data: cart }),
            "/me": () => member ? send({
                data: { userId: user.id, email: user.email, roles: ["reseller"], permissions: [], mfaRequired: false },
            }) : denied(),
            "/me/profile": () => member ? send({
                data: { display_name: ALICE_NAME, username: "alice", customer_code: "PRIVATE-CODE", avatar_path: null },
            }) : denied(),
            "/wallet": () => member ? send({ data: { balance_satang: 98765400 } }) : denied(),
            "/premium/reseller-prices": () => member
                ? send({ data: Object.fromEntries(demoProducts.map(({ id }) => [id, 4321])) }) : denied(),
        };
        // ราคาตัวแทนต่อแพ็กเกจ (lib/agent-prices.ts withAgentPrices)
        if (/^\/products\/[^/]+\/agent-prices$/.test(path)) return member
            ? send({ data: Object.fromEntries(demoProducts.flatMap((p) => demoProduct(p.slug)?.variants ?? []).map(({ id }) => [id, 4321])) })
            : send({ data: {} });
        const product = path.match(/^\/products\/([^/]+)$/)?.[1];
        if (product) {
            const found = demoProduct(product);
            return found ? send({ data: found }) : send({ error: { code: "not_found", message: "ไม่พบ" } }, 404);
        }
        if (path.startsWith("/premium/products/")) return send({ data: [] });
        const route = routes[path];
        return route ? route() : send({ error: { code: "not_found", message: path } }, 404);
    });
    return new Promise<() => void>((resolve) => {
        server.listen(API_PORT, "127.0.0.1", () => resolve(() => void server.close()));
    });
}
