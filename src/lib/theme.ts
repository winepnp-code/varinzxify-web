import type { LogoAnimSettings, LogoAnimStyle } from "@api/modules/settings/types/settings.type";

import { DEFAULT_BODY_FONT, DEFAULT_HEADING_FONT, type ThemeFont } from "./validators/theme-fonts";

/**
 * ธีมสีของเว็บ: แอดมินเลือกชุดสีสำเร็จรูปหรือกำหนดเอง (สีหลัก สีรอง สีพื้นหลัง โหมดสว่าง/มืด ความโค้งมุม)
 * ตัวแปร CSS ที่เหลือ (ตัวอักษร การ์ด เส้นขอบ พื้นอ่อน ฯลฯ) คำนวณจากค่าเหล่านี้ให้อ่านง่ายทุกชุดสี
 * ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์ (layout ฝัง <style>) และหน้าแอดมิน (ตัวอย่างสด)
 */
export interface ThemeValue {
    preset?: string;
    primary: string;
    accent?: string;
    background: string;
    mode: "light" | "dark";
    /** พื้นหลังขาวล้วน เลือกแยกหน้าร้าน / หลังบ้าน → surfaceTheme() */
    white_store?: boolean;
    white_admin?: boolean;
    radius?: number;
    heading_font?: ThemeFont;
    body_font?: ThemeFont;
    /** แอนิเมชันโลโก้หัวเว็บ → components/ui/animated-logo.tsx */
    logo_anim?: LogoAnimSettings;
}

export type { LogoAnimSettings, LogoAnimStyle };

/** ค่าเริ่มต้นแอนิเมชันโลโก้: ต้องตรงกับ settingSchemas.theme.logo_anim ฝั่ง API */
export const DEFAULT_LOGO_ANIM: LogoAnimSettings = {
    enabled: true,
    style: "mask",
    loop: true,
    speed: 1,
    hold: 2.5,
    hover: true,
};

/** แบบแอนิเมชันโลโก้ที่แอดมินเลือกได้ (หน้าธีม theme-editor.tsx) */
export const LOGO_ANIM_STYLES: { key: LogoAnimStyle; label: string }[] = [
    { key: "mask", label: "01 · Mask Reveal" },
    { key: "letters", label: "02 · Letter by Letter" },
    { key: "sweep", label: "03 · Light Sweep" },
];

/** เติมค่าที่ขาด + บีบค่าให้อยู่ในช่วงที่ API ยอมรับ */
export function normalizeLogoAnim(v: Partial<LogoAnimSettings> | null | undefined): LogoAnimSettings {
    const d = DEFAULT_LOGO_ANIM;
    const num = (n: unknown, min: number, max: number, def: number) =>
        typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
    return {
        enabled: typeof v?.enabled === "boolean" ? v.enabled : d.enabled,
        style: LOGO_ANIM_STYLES.some((s) => s.key === v?.style) ? v!.style! : d.style,
        loop: typeof v?.loop === "boolean" ? v.loop : d.loop,
        speed: num(v?.speed, 0.5, 2, d.speed),
        hold: num(v?.hold, 1, 6, d.hold),
        hover: typeof v?.hover === "boolean" ? v.hover : d.hover,
    };
}

export const THEME_FONT_OPTIONS = {
    kanit: { label: "Kanit", family: "Kanit" },
    prompt: { label: "Prompt", family: "Prompt" },
    anuphan: { label: "Anuphan", family: "Anuphan Variable" },
    "noto-sans-thai": { label: "Noto Sans Thai", family: "Noto Sans Thai Variable" },
    sarabun: { label: "Sarabun", family: "Sarabun" },
    "ibm-plex-sans-thai": { label: "IBM Plex Sans Thai", family: "IBM Plex Sans Thai" },
    "bai-jamjuree": { label: "Bai Jamjuree", family: "Bai Jamjuree" },
} satisfies Record<ThemeFont, { label: string; family: string }>;

const normalizeFont = (font: ThemeFont | undefined, fallback: ThemeFont): ThemeFont =>
    font && Object.hasOwn(THEME_FONT_OPTIONS, font) ? font : fallback;

export const THEME_PRESETS: {
    key: string;
    name: string;
    collection?: "pastel" | "trend-2027";
    value: Omit<ThemeValue, "preset" | "heading_font" | "body_font" | "white_store" | "white_admin">;
}[] = [
    {
        // สีจากไอคอนแอปจิ้งจอก + การ์ดกระจกใส (styles/glass.css)
        key: "fox-glass",
        name: "จิ้งจอกกลาส",
        collection: "pastel",
        value: { primary: "#1b57c8", accent: "#c25fd0", background: "#f3f8ff", mode: "light", radius: 1.5 },
    },
    {
        key: "sakura",
        name: "ชมพูพาสเทล",
        collection: "pastel",
        value: { primary: "#b83e78", accent: "#7c5cc4", background: "#fffbfc", mode: "light", radius: 1.25 },
    },
    {
        key: "lavender",
        name: "ลาเวนเดอร์",
        collection: "pastel",
        value: { primary: "#7c4dcc", accent: "#d9468f", background: "#fbfaff", mode: "light", radius: 1.25 },
    },
    {
        key: "ocean",
        name: "ฟ้าทะเล",
        value: { primary: "#1f6fd1", accent: "#0f9b8e", background: "#f7fbff", mode: "light", radius: 1 },
    },
    {
        key: "mint",
        name: "มิ้นต์",
        collection: "pastel",
        value: { primary: "#0f8a6c", accent: "#2b7bd6", background: "#f6fdfa", mode: "light", radius: 1.25 },
    },
    {
        key: "peach",
        name: "พีช",
        collection: "pastel",
        value: { primary: "#c2552b", accent: "#c23b6b", background: "#fffaf6", mode: "light", radius: 1.5 },
    },
    {
        key: "rose",
        name: "แดงกุหลาบ",
        value: { primary: "#c0263d", accent: "#9b3fb5", background: "#fffafa", mode: "light", radius: 0.75 },
    },
    {
        key: "night",
        name: "กลางคืน",
        value: { primary: "#a78bfa", accent: "#f472b6", background: "#0f0d17", mode: "dark", radius: 1.25 },
    },
    {
        key: "gold",
        name: "ดำทอง",
        value: { primary: "#e0b04f", accent: "#f2d58a", background: "#0d0d0d", mode: "dark", radius: 0.5 },
    },
    {
        key: "matcha",
        name: "มัทฉะ",
        value: { primary: "#496b25", accent: "#9d5c24", background: "#fbfcf3", mode: "light", radius: 1.1 },
    },
    {
        key: "butter",
        name: "ครีมวานิลลา",
        collection: "pastel",
        value: { primary: "#8e5917", accent: "#a1456b", background: "#fffaf0", mode: "light", radius: 1.5 },
    },
    {
        key: "lilac-mint",
        name: "ม่วงมิ้นต์",
        collection: "pastel",
        value: { primary: "#6545a4", accent: "#237e71", background: "#f5fcfa", mode: "light", radius: 1.4 },
    },
    {
        key: "berry-milk",
        name: "เบอร์รีนมสด",
        collection: "pastel",
        value: { primary: "#a02f61", accent: "#7448a0", background: "#fff6fa", mode: "light", radius: 1.5 },
    },
    {
        key: "denim",
        name: "ฟ้าเดนิม",
        value: { primary: "#315f9a", accent: "#20796f", background: "#f3f8ff", mode: "light", radius: 0.9 },
    },
    {
        key: "cocoa",
        name: "โกโก้ครีม",
        value: { primary: "#794733", accent: "#a54858", background: "#fdf7f1", mode: "light", radius: 1.1 },
    },
    {
        key: "aurora",
        name: "ออโรรา",
        value: { primary: "#6ce3ba", accent: "#b49bfe", background: "#101922", mode: "dark", radius: 1.25 },
    },
    {
        key: "midnight-blue",
        name: "น้ำเงินเที่ยงคืน",
        value: { primary: "#90c5ff", accent: "#69dbc7", background: "#101827", mode: "dark", radius: 1 },
    },
    {
        key: "plum-night",
        name: "พลัมเข้ม",
        value: { primary: "#ed9ed7", accent: "#bcadff", background: "#211423", mode: "dark", radius: 1.25 },
    },
    {
        key: "ember",
        name: "ส้มอำพัน",
        value: { primary: "#ffad7c", accent: "#ef99ae", background: "#221614", mode: "dark", radius: 0.75 },
    },
    {
        key: "aqua-frost",
        name: "ฟ้าน้ำแข็ง",
        collection: "pastel",
        value: { primary: "#176d79", accent: "#74cfd0", background: "#f0fcfc", mode: "light", radius: 1.25 },
    },
    {
        key: "cloud-blue",
        name: "ฟ้าแป้ง",
        collection: "pastel",
        value: { primary: "#3b608e", accent: "#a5bdd9", background: "#f2f8ff", mode: "light", radius: 1.25 },
    },
    {
        key: "lilac-haze",
        name: "ม่วงหมอก",
        collection: "pastel",
        value: { primary: "#66498d", accent: "#b8a6dc", background: "#f8f5ff", mode: "light", radius: 1.25 },
    },
    {
        key: "rose-linen",
        name: "ชมพูกุหลาบลินิน",
        collection: "pastel",
        value: { primary: "#883c58", accent: "#c98591", background: "#fff7f6", mode: "light", radius: 1.25 },
    },
    {
        key: "lemon-ice",
        name: "เลมอนไอซ์",
        collection: "pastel",
        value: { primary: "#775516", accent: "#e4cf6b", background: "#fffbe9", mode: "light", radius: 1.25 },
    },
    {
        key: "sage-linen",
        name: "เขียวเสจ",
        collection: "pastel",
        value: { primary: "#456948", accent: "#a5bf9c", background: "#f3f8f1", mode: "light", radius: 1.25 },
    },
    {
        key: "pistachio-cream",
        name: "พิสตาชิโอครีม",
        collection: "pastel",
        value: { primary: "#526c2c", accent: "#c2d591", background: "#fbfcef", mode: "light", radius: 1.25 },
    },
    {
        key: "apricot-cloud",
        name: "แอปริคอตนุ่ม",
        collection: "pastel",
        value: { primary: "#914829", accent: "#e9a380", background: "#fff6ef", mode: "light", radius: 1.25 },
    },
    {
        key: "aqua-splash",
        name: "อควาสดใส",
        collection: "trend-2027",
        value: { primary: "#006871", accent: "#34ccd0", background: "#effdff", mode: "light", radius: 1.25 },
    },
    {
        key: "hot-pop-pink",
        name: "ชมพูป๊อป",
        collection: "trend-2027",
        value: { primary: "#a81464", accent: "#f34b9e", background: "#fff4fa", mode: "light", radius: 1.25 },
    },
    {
        key: "energy-orange",
        name: "ส้มสด",
        collection: "trend-2027",
        value: { primary: "#9c3a10", accent: "#ff8a48", background: "#fff6eb", mode: "light", radius: 1.25 },
    },
    {
        key: "luminous-cobalt",
        name: "โคบอลต์ไลม์",
        collection: "trend-2027",
        value: { primary: "#b3c9ff", accent: "#d3f27a", background: "#101837", mode: "dark", radius: 1.25 },
    },
    {
        key: "electric-lavender",
        name: "ลาเวนเดอร์ไฟฟ้า",
        collection: "trend-2027",
        value: { primary: "#7057e8", accent: "#ef86c1", background: "#f6f3ff", mode: "light", radius: 1.5 },
    },
    {
        key: "ultraviolet",
        name: "อัลตราไวโอเลต",
        collection: "trend-2027",
        value: { primary: "#c7b8ff", accent: "#ff9ecb", background: "#171126", mode: "dark", radius: 1.5 },
    },
    {
        key: "liquid-chrome",
        name: "โครมล้ำยุค",
        collection: "trend-2027",
        value: { primary: "#8fc7d9", accent: "#b8a7df", background: "#11171d", mode: "dark", radius: 0.75 },
    },
    {
        key: "butter-yellow",
        name: "เหลืองบัตเตอร์",
        collection: "trend-2027",
        value: { primary: "#806300", accent: "#9c6cc4", background: "#fffbea", mode: "light", radius: 1.5 },
    },
    {
        key: "tangerine-pop",
        name: "ส้มแมนดารินป๊อป",
        collection: "trend-2027",
        value: { primary: "#b54d13", accent: "#d64e88", background: "#fff7f0", mode: "light", radius: 1.25 },
    },
    {
        key: "digital-ocean",
        name: "มหาสมุทรดิจิทัล",
        collection: "trend-2027",
        value: { primary: "#8ed7ff", accent: "#61e8c5", background: "#0b1d2a", mode: "dark", radius: 1 },
    },
    {
        key: "digital-mint",
        name: "มิ้นต์ดิจิทัล",
        collection: "trend-2027",
        value: { primary: "#087d67", accent: "#7a63ca", background: "#effcf7", mode: "light", radius: 1.25 },
    },
    {
        key: "cherry-electric",
        name: "เชอร์รีไฟฟ้า",
        collection: "trend-2027",
        value: { primary: "#ec5e93", accent: "#f5b84b", background: "#24131a", mode: "dark", radius: 1.25 },
    },
];

/** ธีมกระจกใส: ชุด fox-glass หรือชุดนี้ที่แอดมินปรับสีต่อ → app/layout.tsx ใส่ data-surface="glass" */
export const GLASS_CUSTOM = "fox-glass-custom";
export const isGlassTheme = (theme: Partial<ThemeValue> | null | undefined) =>
    theme?.preset === "fox-glass" || theme?.preset === GLASS_CUSTOM;

export const DEFAULT_THEME: ThemeValue = {
    preset: "sakura",
    ...THEME_PRESETS.find((preset) => preset.key === "sakura")!.value,
    heading_font: DEFAULT_HEADING_FONT,
    body_font: DEFAULT_BODY_FONT,
    logo_anim: DEFAULT_LOGO_ANIM,
};

type RGB = [number, number, number];
const HEX = /^#[0-9a-f]{6}$/i;

function rgb(hex: string): RGB {
    const n = Number.parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const hex = ([r, g, b]: RGB) =>
    `#${[r, g, b]
        .map((v) =>
            Math.round(Math.min(255, Math.max(0, v)))
                .toString(16)
                .padStart(2, "0"),
        )
        .join("")}`;
/** ผสมสี a กับ b (t = สัดส่วนของ b) */
const mix = (a: string, b: string, t: number) => {
    const x = rgb(a);
    const y = rgb(b);
    return hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
};
function luminance(c: string) {
    const [r, g, b] = rgb(c).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }) as RGB;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
    const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (l1 + 0.05) / (l2 + 0.05);
}
/** ตัวอักษรบนพื้นสีนี้: ขาวหรือเข้ม ตามค่าที่อ่านง่ายกว่า */
const onColor = (c: string) => (contrast(c, "#ffffff") >= contrast(c, "#1a1320") ? "#ffffff" : "#1a1320");

/** คงเฉดข้อความเดิมเท่าที่ทำได้ แล้วปรับจนอ่านบนพื้นได้ตามเกณฑ์ */
function readableAccent(foreground: string, background: string) {
    const target = contrast(background, "#ffffff") > contrast(background, "#000000") ? "#ffffff" : "#000000";
    for (let attempt = 0; attempt < 5 && contrast(foreground, background) < 4.5; attempt++) {
        foreground = mix(foreground, target, 0.24);
    }
    return contrast(foreground, background) >= 4.5 ? foreground : target;
}

export function normalizeTheme(
    v: Partial<ThemeValue> | null | undefined,
): ThemeValue & Required<Pick<ThemeValue, "heading_font" | "body_font" | "logo_anim" | "white_store" | "white_admin">> {
    const base = DEFAULT_THEME;
    const ok = (c: unknown, d: string) => (typeof c === "string" && HEX.test(c) ? c : d);
    const mode = v?.mode === "dark" ? "dark" : "light";
    return {
        preset: v?.preset ?? "custom",
        primary: ok(v?.primary, base.primary),
        accent: ok(v?.accent, mix(ok(v?.primary, base.primary), "#4b3590", 0.6)),
        background: ok(v?.background, mode === "dark" ? "#0f0d17" : base.background),
        mode,
        white_store: v?.white_store === true,
        white_admin: v?.white_admin === true,
        radius: typeof v?.radius === "number" ? Math.min(2, Math.max(0, v.radius)) : 1.25,
        heading_font: normalizeFont(v?.heading_font, DEFAULT_HEADING_FONT),
        body_font: normalizeFont(v?.body_font, DEFAULT_BODY_FONT),
        logo_anim: normalizeLogoAnim(v?.logo_anim),
    };
}

/**
 * ธีมที่ใช้จริงของแต่ละฝั่ง: store = หน้าร้าน · admin = หลังบ้าน
 * เปิด "พื้นหลังขาว" ของฝั่งไหน ฝั่งนั้นได้พื้นขาวล้วน + โหมดสว่าง (ชุดสีมืดจึงต้องสลับโหมด ไม่งั้นตัวอักษรขาวบนพื้นขาว)
 * สีหลัก/สีรองยังเป็นของชุดเดิม · themeVars ปรับสีหลักให้เข้มพออ่านบนพื้นขาวให้เอง
 */
export function surfaceTheme(input: Partial<ThemeValue> | null | undefined, side: "store" | "admin") {
    const t = normalizeTheme(input);
    const white = side === "store" ? t.white_store : t.white_admin;
    return white ? { ...t, mode: "light" as const, background: "#ffffff" } : t;
}

/** ปรับสีไปทาง target ทีละนิดจนอ่านได้ (4.5:1) แม้อยู่บนพื้นอ่อนของสีตัวเอง (ปุ่มที่เลือกอยู่ bg-primary/12) ที่วางบนพื้นหน้า surface */
function readablePrimary(color: string, surface: string, target: string) {
    let c = color;
    for (let i = 0; i < 40 && contrast(c, mix(surface, c, 0.12)) < 4.5; i++) c = mix(c, target, 0.03);
    return c;
}

/** ตัวแปร CSS ทั้งชุดของธีม */
export function themeVars(input: Partial<ThemeValue> | null | undefined): Record<string, string> {
    const t = normalizeTheme(input);
    const a = t.accent!;
    const bg = t.background;
    const fontVars = {
        "--theme-heading-font": `"${THEME_FONT_OPTIONS[t.heading_font].family}"`,
        "--theme-body-font": `"${THEME_FONT_OPTIONS[t.body_font].family}"`,
    };
    if (t.mode === "dark") {
        const card = mix(bg, "#ffffff", 0.05);
        const p = readablePrimary(t.primary, card, "#ffffff");
        const fg = mix("#f5f1f7", p, 0.06);
        const accent = mix(bg, a, 0.22);
        return {
            ...fontVars,
            "--radius": `${t.radius}rem`,
            "--background": bg,
            "--foreground": fg,
            "--card": card,
            "--card-foreground": fg,
            "--popover": mix(bg, "#ffffff", 0.07),
            "--popover-foreground": fg,
            "--primary": p,
            "--primary-foreground": onColor(p),
            "--secondary": mix(bg, p, 0.22),
            "--secondary-foreground": mix(p, "#ffffff", 0.55),
            "--muted": mix(bg, "#ffffff", 0.08),
            "--muted-foreground": mix("#b9b0c0", p, 0.12),
            "--accent": accent,
            "--accent-foreground": readableAccent(mix(a, "#ffffff", 0.55), accent),
            "--destructive": "#ff7b6e",
            "--destructive-foreground": "#1a1320",
            "--border": mix(bg, "#ffffff", 0.17),
            "--input": mix(bg, "#ffffff", 0.3), // ขอบปุ่มและช่องกรอก ต้องเห็นชัดกว่าเส้นแบ่งทั่วไป
            "--ring": mix(p, bg, 0.3),
            "--pastel-pink": mix(bg, "#f472b6", 0.18),
            "--pastel-lavender": mix(bg, "#a78bfa", 0.18),
            "--pastel-mint": mix(bg, "#34d399", 0.16),
            "--pastel-peach": mix(bg, "#fb923c", 0.16),
            "--pastel-sky": mix(bg, "#60a5fa", 0.16),
            "--success": "#4ade80",
            "--success-foreground": "#1a1320",
            "--warning": "#fbbf24",
        };
    }
    // โหมดสว่าง: สีหลักต้องเข้มพอให้ตัวอักษรขาวอ่านได้ — ถ้าอ่อนไปจะถูกปรับให้เข้มขึ้นอัตโนมัติ
    const primary = readablePrimary(t.primary, "#ffffff", "#000000");
    const fg = mix(primary, "#1a1320", 0.78);
    const accent = mix(a, "#ffffff", 0.88);
    return {
        ...fontVars,
        "--radius": `${t.radius}rem`,
        "--background": bg,
        "--foreground": fg,
        "--card": "#ffffff",
        "--card-foreground": fg,
        "--popover": "#ffffff",
        "--popover-foreground": fg,
        "--primary": primary,
        "--primary-foreground": onColor(primary),
        "--secondary": mix(primary, "#ffffff", 0.88),
        "--secondary-foreground": mix(primary, "#000000", 0.35),
        "--muted": mix(primary, bg, 0.93),
        "--muted-foreground": mix(primary, "#5f5560", 0.62),
        "--accent": accent,
        // อ่านได้ทั้งบนพื้นสีรองและป้ายพื้นม่วงอ่อน (bg-pastel-lavender)
        "--accent-foreground": readableAccent(readableAccent(mix(a, "#000000", 0.35), accent), "#eee7fb"),
        "--destructive": "#b83427",
        "--destructive-foreground": "#ffffff",
        "--border": mix(primary, "#ffffff", 0.82),
        "--input": mix(primary, "#ffffff", 0.6), // ขอบปุ่มและช่องกรอก ต้องเห็นชัดกว่าเส้นแบ่งทั่วไป
        "--ring": mix(primary, "#ffffff", 0.45),
        "--pastel-pink": "#fce7ef",
        "--pastel-lavender": "#eee7fb",
        "--pastel-mint": "#e3f6f1",
        "--pastel-peach": "#ffede3",
        "--pastel-sky": "#e6f1fd",
        "--success": "#0c6b4e",
        "--success-foreground": "#ffffff",
        "--warning": "#8f5106",
    };
}

/**
 * CSS สำหรับ layout ใช้สีที่ผ่านการตรวจและชื่อฟอนต์จากรายการที่กำหนดไว้
 * สีหลังบ้านต่างจากหน้าร้าน (เลือกพื้นขาวแยกกัน) → เพิ่มชุดที่ 2 ที่ทำงานเมื่อหน้านั้นมี .vz-dash (app/admin/layout.tsx)
 * ใส่ที่ :root ทั้งคู่ เพราะ Drawer/Modal อยู่นอกกล่องหลังบ้าน แต่ต้องได้สีเดียวกัน
 */
export function themeCss(input: Partial<ThemeValue> | null | undefined) {
    const css = (side: "store" | "admin") => {
        const theme = surfaceTheme(input, side);
        const vars = Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v}`);
        // พื้นหลังบ้านปกติเป็นสีอ่อนตามธีม (app/admin/layout.tsx) · เลือกขาว = ขาวล้วน
        if (side === "admin" && theme.white_admin) vars.push("--admin-page:#ffffff");
        return `{${vars.join(";")};color-scheme:${theme.mode}}`;
    };
    const { white_store, white_admin } = normalizeTheme(input);
    return `:root${css("store")}${white_store === white_admin && !white_admin ? "" : `:root:has(.vz-dash)${css("admin")}`}`;
}

/** คลาสโหมดมืดของ <html>: มืดทั้งเว็บ = dark · มืดฝั่งเดียว = dark-store / dark-admin (ใช้ใน overlay.css, dashboard.css, glass.css) */
export function darkClass(input: Partial<ThemeValue> | null | undefined) {
    const store = surfaceTheme(input, "store").mode === "dark";
    const admin = surfaceTheme(input, "admin").mode === "dark";
    return store && admin ? "dark" : store ? "dark-store" : admin ? "dark-admin" : undefined;
}
