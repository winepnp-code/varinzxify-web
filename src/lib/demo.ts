/**
 * ข้อมูลตัวอย่างสำหรับ "demo mode" (ยังไม่ได้ตั้งค่า Supabase) — ใช้ดูหน้าตาและรัน e2e เท่านั้น
 * Production อ่านจากฐานข้อมูลเสมอ (สเปกข้อ 17: ห้ามใช้ hardcoded data เป็นฐานข้อมูลหลัก)
 */
import { DEFAULT_UI } from "@/lib/ui-settings";
import { DEFAULT_LEGAL } from "@/lib/legal-content";
import { HOME_SECTIONS } from "@/lib/validators/access";
import type { ProductDetail, ProductListItem } from "@api/modules/products";
import type { StoreSettings } from "@api/modules/settings";

const now = new Date().toISOString();
const cat = (slug: string, name: string) => ({ slug, name });

function item(
    slug: string,
    name: string,
    c: { slug: string; name: string },
    price: number,
    orig: number | null,
    extra: Partial<ProductListItem> = {},
): ProductListItem {
    return {
        id: `demo-${slug}`,
        slug,
        name,
        short_description: null,
        kind: "app",
        status: "active",
        rating_avg: 4.8,
        rating_count: 120,
        sold_count: 300,
        is_featured: true,
        created_at: now,
        category: c,
        image: null,
        from_price_satang: price,
        original_price_satang: orig,
        sale_badge: null,
        ...extra,
    } as ProductListItem;
}

export const demoProducts: ProductListItem[] = [
    item("netflix", "Netflix", cat("movies-series", "Movies & Series"), 4900, null, {
        short_description: "หารจอ · 7–30 วัน",
    }),
    item("iqiyi", "iQIYI GOLD", cat("streaming", "Streaming"), 5900, null, { short_description: "ซีรีส์เอเชียครบ" }),
    item("spotify", "Spotify Premium", cat("music", "Music"), 9900, 13900, { short_description: "ฟังเพลงไม่มีโฆษณา" }),
    item("canva-pro", "Canva Pro", cat("design-tools", "Design Tools"), 7900, null, {
        short_description: "เทมเพลตพรีเมียม",
    }),
    item("ai-assistant", "AI Assistant Pro", cat("ai-tools", "AI Tools"), 59000, 79000, {
        short_description: "แพ็กเกจผู้ช่วย AI",
        is_featured: false,
    }),
    item("free-fire", "Free Fire", cat("games", "เติมเกม"), 3500, null, {
        short_description: "เพชร · ส่งทันที",
        kind: "game",
        is_featured: false,
    }),
];

export const demoCategories = [
    ["movies-series", "Movies & Series", "clapperboard"],
    ["streaming", "Streaming", "tv"],
    ["music", "Music", "music"],
    ["ai-tools", "AI Tools", "sparkles"],
    ["design-tools", "Design Tools", "palette"],
    ["productivity", "Productivity", "briefcase"],
    ["education", "Education", "graduation-cap"],
    ["other-apps", "Other Applications", "layout-grid"],
    ["games", "เติมเกม", "gamepad-2"],
].map(([slug, name, icon], i) => ({
    id: `demo-c${i}`,
    slug: slug!,
    name: name!,
    kind: slug === "games" ? ("game" as const) : ("app" as const),
    icon: icon!,
    sort: i,
    product_count: 1,
}));

export function demoProduct(slug: string): ProductDetail | null {
    const base = demoProducts.find((p) => p.slug === slug);
    if (!base) return null;
    const variant = (
        code: string,
        name: string,
        days: number | null,
        price: number,
        orig: number | null,
        available: number | null,
    ) => ({
        id: `demo-${slug}-${code}`,
        product_id: base.id,
        code,
        name,
        account_type: "บัญชีร้าน",
        duration_days: days,
        original_price_satang: orig,
        sale_price_satang: price,
        stock: null,
        devices: ["มือถือ", "คอม", "ทีวี"],
        warranty: "ประกันตลอดอายุแพ็กเกจ",
        active: true,
        sort: 0,
        available,
        delivery_mode: "inventory",
        stock_counter: null,
        low_stock_threshold: 3,
        warranty_days: days,
        renewable: true,
    });
    return {
        ...base,
        category_id: "demo",
        description: "แพ็กเกจลิขสิทธิ์ถูกต้อง ส่งข้อมูลการใช้งานทันทีหลังชำระเงิน",
        image_path: null,
        requires_uid: base.kind === "game",
        sort: 0,
        category: base.category,
        images: [],
        variants:
            base.kind === "game"
                ? [
                      variant("d100", "100 เพชร", null, 3500, null, null),
                      variant("d310", "310 เพชร", null, 10000, null, null),
                  ]
                : [
                      variant("7d", "จอนอก 7 วัน", 7, base.from_price_satang ?? 4900, null, 12),
                      variant("30d", "หาร 5 จอ 30 วัน", 30, 12900, 15900, 2),
                  ],
        addons: [],
    } as unknown as ProductDetail;
}

export const demoSettings: StoreSettings = {
    // ช่องทางขาย (lib/channels.ts) — โหมด demo เปิดทุกช่องทางให้ลองดู
    channels: { home: "shop", shop: true, topup: true, games: true, fonts: true, mobile: true, cards: true },
    store: { name: "varinzxify", tagline: "แอปพรีเมียมครบ จบในร้านเดียว", logo_path: null, favicon_path: null },
    theme: {
        preset: "sakura",
        primary: "#b83e78",
        accent: "#7c5cc4",
        background: "#fffbfc",
        mode: "light",
        radius: 1.25,
    },
    // หน้าตา & การเคลื่อนไหว (โหมด demo ใช้ค่าเริ่มต้น)
    ui: DEFAULT_UI,
    contact: {
        hours: "ทุกวัน 09:00–24:00",
        floating: true,
        channels: [
            { type: "line", label: "LINE ร้าน", value: "@varinzxify", icon: "brand:line", enabled: true },
            { type: "email", label: "อีเมล", value: "support@example.com", icon: "mail", enabled: true },
        ],
    },
    effects: {
        enabled: true,
        allow_customer: true,
        schedule: [
            { effect: "fireworks", from: "12-28", to: "01-03", label: "ปีใหม่" },
            { effect: "snow", from: "12-15", to: "12-27", label: "คริสต์มาส" },
        ],
    },
    music: {
        enabled: true,
        source: "file",
        songs: [
            { src: "builtin:fox-walk", title: "" },
            { src: "builtin:cozy-cafe", title: "" },
            { src: "builtin:star-dream", title: "" },
        ],
        audio_url: null,
        audio_title: "",
        instrument: "fox",
        floating_notes: true,
        tint: "theme",
        pages: "all",
        melody: "auto",
        panel: "cute",
        style: "vinyl",
        autoplay: true,
        cover_path: null,
        cover_url: null,
        note_color: "theme",
        disc_color: "theme",
        position: "bottom-left",
        default_volume: 25,
        loop: true,
        shuffle: false,
        playlist: [],
        festive: [],
    },
    payment_info: {
        bank_name: "[ธนาคาร]",
        account_name: "[ชื่อบัญชี]",
        account_no: "[เลขบัญชี]",
        promptpay_id: "[พร้อมเพย์]",
        promptpay: true,
        truemoney: true,
        bank_transfer: true,
    },
    star_rules: { satang_per_star: 1000, expire_days: 365, review_stars: 2, referral_stars: 0, card_slots: 10 },
    referral_offer: { referrer_baht: 10, friend_baht: 5, min_spend_baht: 300, hold_days: 7, max_per_month: 10 },
    features: { reviews: true, rewards: true, membership: true, referrals: true, coupons: true, flash_sale: true },
    product_display: { page_size: 24, show_stock: true, show_sold: true, default_sort: "popular" },
    legal: DEFAULT_LEGAL,
    home_text: { hero_title: "แอปพรีเมียมครบ จบในร้านเดียว", hero_subtitle: "ราคาน่ารัก ส่งไว มีประกันทุกแพ็กเกจ" },
};

export const demoSections = HOME_SECTIONS.map((key, i) => ({ key, enabled: true, sort: i + 1, settings: {} }));

export const demoContent = {
    announcements: [{ id: "a1", message: "เปิดให้บริการ 24 ชม. · ส่งอัตโนมัติภายในไม่กี่นาที", link: null, image_path: null }],
    banners: [
        {
            id: "b1",
            placement: "hero" as const,
            title: demoSettings.home_text.hero_title,
            subtitle: demoSettings.home_text.hero_subtitle,
            image_path: null,
            link: "/products",
        },
        {
            id: "b2",
            placement: "promo" as const,
            title: "VIP ลดเพิ่มแอปพรีเมียมและฟอนต์",
            subtitle: "สมัครวันนี้รับดาว x2",
            image_path: null,
            link: "/membership",
        },
    ],
    faqs: [
        { id: "f1", question: "ซื้อแล้วได้รับสินค้าเมื่อไร", answer: "ระบบส่งอัตโนมัติหลังชำระเงินสำเร็จ ส่วนใหญ่ภายในไม่กี่นาที" },
        {
            id: "f2",
            question: "ถ้าใช้งานไม่ได้ต้องทำอย่างไร",
            answer: "แจ้งเคลมที่หน้าแจ้งเคลมสินค้า ทีมงานดำเนินการตามเงื่อนไขประกันของแพ็กเกจ",
        },
        { id: "f3", question: "ชำระเงินได้ช่องทางไหนบ้าง", answer: "PromptPay, TrueMoney Wallet และโอนผ่านธนาคาร (แนบสลิป)" },
    ],
    plans: [
        {
            code: "regular",
            name: "สมาชิกทั่วไป",
            price_satang: 0,
            duration_days: null,
            discount_percent: 0,
            star_multiplier: 1,
            perks: ["สะสมดาวทุกการสั่งซื้อ"],
        },
        {
            code: "vip_monthly",
            name: "VIP รายเดือน",
            price_satang: 9900,
            duration_days: 30,
            discount_percent: 5,
            star_multiplier: 1.5,
            perks: ["ส่วนลด 5% แอปพรีเมียมและฟอนต์", "ดาว x1.5", "คูปองพิเศษรายเดือน"],
        },
        {
            code: "vip_yearly",
            name: "VIP รายปี",
            price_satang: 99000,
            duration_days: 365,
            discount_percent: 8,
            star_multiplier: 2,
            perks: ["ส่วนลด 8% แอปพรีเมียมและฟอนต์", "ดาว x2", "คูปองพิเศษ", "เคลมด่วน"],
        },
    ],
    rewards: [
        {
            id: "r1",
            name: "ส่วนลด 20 บาท",
            description: "คูปองใช้ได้กับทุกสินค้า",
            stars_cost: 10,
            reward_type: "discount",
            stock: null,
        },
        {
            id: "r2",
            name: "ต่ออายุฟรี 7 วัน",
            description: "สำหรับแพ็กเกจที่ร่วมรายการ",
            stars_cost: 30,
            reward_type: "free_package",
            stock: 100,
        },
    ],
};

export const demoReviews = [
    {
        id: "rv1",
        rating: 5,
        body: "ส่งไวมาก ใช้งานได้ทันที",
        created_at: now,
        product: { name: "Netflix", slug: "netflix" },
        images: [],
    },
    {
        id: "rv2",
        rating: 5,
        body: "แอดมินตอบไว เคลมง่าย",
        created_at: now,
        product: { name: "Spotify Premium", slug: "spotify" },
        images: [],
    },
    {
        id: "rv3",
        rating: 4,
        body: "ราคาดี คุ้มค่า",
        created_at: now,
        product: { name: "Canva Pro", slug: "canva-pro" },
        images: [],
    },
];

/** ไทม์ไลน์ตัวอย่าง (โหมดเดโม) */
export function demoActivity() {
    const now = Date.now();
    const rows: [string, "purchase" | "product_new" | "restock", string | null, string, string | null][] = [
        ["a1", "purchase", "wi***y", "Netflix Premium", "จอนอก 7 วัน"],
        ["a2", "restock", null, "YouTube Premium", "เติมสต๊อกแล้ว"],
        ["a3", "purchase", "pa***n", "Spotify Premium", "1 เดือน"],
        ["a4", "product_new", null, "Canva Pro", "สินค้าใหม่"],
        ["a5", "purchase", "ka***e", "Disney+ Hotstar", "30 วัน"],
    ];
    return rows.map(([id, kind, actor_masked, title, detail], i) => ({
        id,
        kind,
        actor_masked,
        title,
        detail,
        created_at: new Date(now - (i * 7 + 2) * 60_000).toISOString(),
        product: null,
    }));
}
