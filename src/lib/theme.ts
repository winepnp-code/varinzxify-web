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
    radius?: number;
}

export const THEME_PRESETS: { key: string; name: string; value: Omit<ThemeValue, "preset"> }[] = [
    {
        key: "sakura",
        name: "ชมพูพาสเทล",
        value: { primary: "#b83e78", accent: "#7c5cc4", background: "#fffbfc", mode: "light", radius: 1.25 },
    },
    {
        key: "lavender",
        name: "ลาเวนเดอร์",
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
        value: { primary: "#0f8a6c", accent: "#2b7bd6", background: "#f6fdfa", mode: "light", radius: 1.25 },
    },
    {
        key: "peach",
        name: "พีช",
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
];

export const DEFAULT_THEME: ThemeValue = { preset: "sakura", ...THEME_PRESETS[0]!.value };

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

export function normalizeTheme(v: Partial<ThemeValue> | null | undefined): ThemeValue {
    const base = DEFAULT_THEME;
    const ok = (c: unknown, d: string) => (typeof c === "string" && HEX.test(c) ? c : d);
    const mode = v?.mode === "dark" ? "dark" : "light";
    return {
        preset: v?.preset ?? "custom",
        primary: ok(v?.primary, base.primary),
        accent: ok(v?.accent, mix(ok(v?.primary, base.primary), "#4b3590", 0.6)),
        background: ok(v?.background, mode === "dark" ? "#0f0d17" : base.background),
        mode,
        radius: typeof v?.radius === "number" ? Math.min(2, Math.max(0, v.radius)) : 1.25,
    };
}

/** ตัวแปร CSS ทั้งชุดของธีม */
export function themeVars(input: Partial<ThemeValue> | null | undefined): Record<string, string> {
    const t = normalizeTheme(input);
    const p = t.primary;
    const a = t.accent!;
    const bg = t.background;
    if (t.mode === "dark") {
        const fg = mix("#f5f1f7", p, 0.06);
        const card = mix(bg, "#ffffff", 0.05);
        return {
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
            "--accent": mix(bg, a, 0.22),
            "--accent-foreground": mix(a, "#ffffff", 0.55),
            "--destructive": "#f05d4f",
            "--border": mix(bg, "#ffffff", 0.12),
            "--input": mix(bg, "#ffffff", 0.16),
            "--ring": mix(p, bg, 0.3),
            "--pastel-pink": mix(bg, "#f472b6", 0.18),
            "--pastel-lavender": mix(bg, "#a78bfa", 0.18),
            "--pastel-mint": mix(bg, "#34d399", 0.16),
            "--pastel-peach": mix(bg, "#fb923c", 0.16),
            "--pastel-sky": mix(bg, "#60a5fa", 0.16),
            "--success": "#4ade80",
            "--warning": "#fbbf24",
        };
    }
    // โหมดสว่าง: สีหลักต้องเข้มพอให้ตัวอักษรขาวอ่านได้ — ถ้าอ่อนไปจะถูกปรับให้เข้มขึ้นอัตโนมัติ
    let primary = p;
    for (let i = 0; i < 6 && contrast(primary, "#ffffff") < 4.5; i++) primary = mix(primary, "#000000", 0.12);
    const fg = mix(primary, "#1a1320", 0.78);
    return {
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
        "--accent": mix(a, "#ffffff", 0.88),
        "--accent-foreground": mix(a, "#000000", 0.35),
        "--destructive": "#c0392b",
        "--border": mix(primary, "#ffffff", 0.88),
        "--input": mix(primary, "#ffffff", 0.8),
        "--ring": mix(primary, "#ffffff", 0.45),
        "--pastel-pink": "#fce7ef",
        "--pastel-lavender": "#eee7fb",
        "--pastel-mint": "#e3f6f1",
        "--pastel-peach": "#ffede3",
        "--pastel-sky": "#e6f1fd",
        "--success": "#0f7a5a",
        "--warning": "#a15c07",
    };
}

/** CSS สำหรับฝังใน <style> ของ layout (ตัวแปรเป็นสีที่ตรวจรูปแบบแล้วเท่านั้น) */
export function themeCss(input: Partial<ThemeValue> | null | undefined) {
    const vars = themeVars(input);
    return `:root{${Object.entries(vars)
        .map(([k, v]) => `${k}:${v}`)
        .join(";")};color-scheme:${normalizeTheme(input).mode}}`;
}
