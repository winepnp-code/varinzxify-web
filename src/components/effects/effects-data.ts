import type { EffectsSettings } from "@api/modules/settings/dtos/settings.dto";

/** รายชื่อเอฟเฟคเทศกาล (ตรวจคีย์กับ API settings.dto) */
export const EFFECT_LIST = [
    { key: "snow", label: "หิมะ" },
    { key: "christmas_tree", label: "ต้นคริสต์มาส" },
    { key: "sakura", label: "ซากุระ" },
    { key: "hearts", label: "หัวใจ" },
    { key: "fireworks", label: "พลุ" },
    { key: "lanterns", label: "โคมแดง" },
    { key: "water", label: "สาดน้ำสงกรานต์" },
    { key: "krathong", label: "กระทง" },
    { key: "halloween", label: "ฮาโลวีน" },
    { key: "confetti", label: "กระดาษสี" },
    { key: "stars", label: "ดาวระยิบ" },
    { key: "bows", label: "หัวใจและโบว์" },
    { key: "butterflies", label: "ผีเสื้อ" },
    { key: "bubbles", label: "ฟองสบู่" },
    { key: "flowers", label: "ดอกไม้และประกาย" },
    { key: "pets", label: "แมวและกระต่าย" },
    { key: "moon", label: "ดวงดาวและพระจันทร์" },
    { key: "clouds", label: "ก้อนเมฆและฟองสบู่" },
    { key: "royal", label: "เพชรและมงกุฎ" },
    { key: "mix", label: "สุ่มทุกลายเส้น" },
    { key: "heart_pulse", label: "หัวใจเรืองแสง" },
    { key: "cats", label: "แมวลายเส้น" },
    { key: "rabbits", label: "กระต่ายลายเส้น" },
    { key: "bears", label: "หมีลายเส้น" },
    { key: "paws", label: "อุ้งเท้า" },
    { key: "bubble_burst", label: "ฟองสบู่แตก" },
    { key: "foxes", label: "จิ้งจอก" },
    { key: "coins", label: "เหรียญ" },
] as const satisfies readonly { key: EffectsSettings["schedule"][number]["effect"]; label: string }[];

export type EffectKey = (typeof EFFECT_LIST)[number]["key"];

export type EffectsConfig = EffectsSettings;
export type EffectStyle = NonNullable<EffectsConfig["style"]>;
export type InteractionEffect = NonNullable<EffectsConfig["click"]>;

export type BackgroundPattern = NonNullable<EffectsConfig["background"]>;
export type CelebrateConfig = NonNullable<EffectsConfig["celebrate"]>;
/** เหตุการณ์ที่ฉลองได้: ซื้อสำเร็จ · เติมเงินเข้า · แลกดาวสำเร็จ */
export type CelebrateEvent = keyof CelebrateConfig;

/** ลายพื้นหลังจาง ๆ (ตรวจคีย์กับ API settings.dto BACKGROUND_PATTERNS) → วาดที่ store-pattern.tsx */
export const PATTERN_LIST = [
    { key: "dots", label: "จุด" },
    { key: "hearts", label: "หัวใจ" },
    { key: "stars", label: "ดาว" },
    { key: "flowers", label: "ดอกไม้" },
    { key: "paws", label: "อุ้งเท้า" },
    { key: "foxes", label: "จิ้งจอก" },
    { key: "clouds", label: "ก้อนเมฆ" },
    { key: "bows", label: "โบว์" },
    { key: "snow", label: "เกล็ดหิมะ" },
    { key: "royal", label: "เพชรและมงกุฎ" },
] as const satisfies readonly { key: BackgroundPattern["pattern"]; label: string }[];

export const DEFAULT_BACKGROUND: BackgroundPattern = { enabled: false, pattern: "dots", opacity: 8 };
/** ร้านที่ยังไม่เคยตั้ง = ปิดทั้งหมด (หน้าร้านเดิมไม่เปลี่ยนเอง) */
export const DEFAULT_CELEBRATE: CelebrateConfig = {
    purchase: { enabled: false, effect: "confetti" },
    topup: { enabled: false, effect: "coins" },
    reward: { enabled: false, effect: "stars" },
};

/** มีเอฟเฟกต์อย่างน้อย 1 อย่างเปิดอยู่ไหม → ใช้ตัดสินว่าจะให้ลูกค้าเห็นตัวเลือกปิดเอฟเฟกต์หรือไม่ */
export const hasAnyEffect = (c: EffectsConfig) =>
    [c, c.floating, c.click, c.trail, c.background, ...Object.values(c.celebrate ?? {})].some((x) => x?.enabled);

export const DEFAULT_EFFECTS: EffectsConfig = { enabled: false, allow_customer: true, schedule: [] };
export const DEFAULT_STYLE: EffectStyle = {
    palette: "theme",
    color: "#e78eb6",
    size: 20,
    speed: 100,
    count: 18,
    opacity: 45,
    direction: "natural",
    area: "edges",
};

const shopDate = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", month: "2-digit", day: "2-digit" });

/** เทศกาลของวันนี้ตามตาราง (รองรับช่วงข้ามปี เช่น 12-28 → 01-03) */
export function scheduledEffect(config: EffectsConfig, now = new Date()) {
    const md = shopDate.format(now).replace("/", "-");
    return (
        config.schedule.find((s) => (s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to)) ?? null
    );
}
