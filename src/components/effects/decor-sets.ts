import { DEFAULT_STYLE, type EffectKey, type EffectStyle, type EffectsConfig } from "./effects-data";

/**
 * ชุดตกแต่งสำเร็จรูป: กดครั้งเดียวได้ลายลอย + พื้นหลัง + คลิก + ฉลอง ที่เข้ากัน
 * แสดงที่ /admin/settings/effects (admin/decor-set-picker.tsx) · เพิ่มชุดใหม่ = เพิ่ม 1 รายการในนี้
 * ไม่แตะปฏิทินเทศกาล หน้าที่แสดง และสิทธิ์ของลูกค้า
 */
type Look = Required<Pick<EffectsConfig, "floating" | "click" | "trail" | "background" | "celebrate" | "style">>;
export type DecorSet = { key: string; name: string; hint: string; icons: EffectKey[]; look: Look };

const on = (effect: EffectKey) => ({ enabled: true, effect });
const off = (effect: EffectKey) => ({ enabled: false, effect });
const look = (
    floating: Look["floating"],
    click: EffectKey,
    trail: Look["trail"],
    background: [Look["background"]["pattern"], number],
    purchase: EffectKey,
    style: Partial<EffectStyle> = {},
): Look => ({
    floating,
    click: on(click),
    trail,
    background: { enabled: true, pattern: background[0], opacity: background[1] },
    celebrate: { purchase: on(purchase), topup: on("coins"), reward: on("stars") },
    style: { ...DEFAULT_STYLE, ...style },
});

export const DECOR_SETS: DecorSet[] = [
    {
        key: "fox",
        name: "จิ้งจอกน้อย",
        hint: "เข้ากับไอคอนร้าน",
        icons: ["foxes", "paws"],
        look: look(on("foxes"), "paws", off("stars"), ["foxes", 8], "foxes", { size: 24, count: 14 }),
    },
    {
        key: "garden",
        name: "สวนดอกไม้",
        hint: "พาสเทล สดใส",
        icons: ["flowers", "sakura"],
        look: look(on("flowers"), "sakura", off("butterflies"), ["flowers", 8], "flowers", { palette: "pastel" }),
    },
    {
        key: "night",
        name: "คืนดาวเต็มฟ้า",
        hint: "เหมาะกับโหมดมืด",
        icons: ["moon", "stars"],
        look: look(on("moon"), "stars", on("stars"), ["stars", 8], "stars", { speed: 60 }),
    },
    {
        key: "pets",
        name: "คาเฟ่สัตว์เลี้ยง",
        hint: "แมว กระต่าย อุ้งเท้า",
        icons: ["cats", "rabbits"],
        look: look(on("pets"), "paws", off("paws"), ["paws", 8], "pets", { palette: "pastel", size: 24 }),
    },
    {
        key: "sweet",
        name: "โบว์หวาน",
        hint: "ชมพู หัวใจ และโบว์",
        icons: ["bows", "hearts"],
        look: look(on("bows"), "heart_pulse", off("hearts"), ["bows", 9], "bows", { palette: "custom", color: "#e78eb6" }),
    },
    {
        key: "sky",
        name: "ก้อนเมฆลอยฟ้า",
        hint: "ลอยช้า ๆ สบายตา",
        icons: ["clouds", "bubbles"],
        look: look(on("clouds"), "bubble_burst", off("bubbles"), ["clouds", 8], "bubbles", {
            direction: "right",
            area: "top",
            speed: 60,
            size: 30,
            count: 10,
        }),
    },
    {
        key: "vip",
        name: "หรูหรา VIP",
        hint: "สีทอง เพชร มงกุฎ",
        icons: ["royal", "stars"],
        look: look(on("royal"), "stars", off("stars"), ["royal", 9], "royal", { palette: "custom", color: "#c9973a", count: 12 }),
    },
    {
        key: "clean",
        name: "เรียบสะอาด",
        hint: "ไม่มีลายลอย เบาเครื่องที่สุด",
        icons: ["confetti", "coins"],
        look: look(off("stars"), "stars", off("stars"), ["dots", 10], "confetti"),
    },
];

/** ใส่ชุดลงในค่าที่กำลังแก้ (ยังไม่บันทึก) · ล้างลายที่บังคับไว้ ไม่งั้นจะทับลายลอยของชุด */
export const applySet = (config: EffectsConfig, set: DecorSet): EffectsConfig => ({
    ...config,
    ...set.look,
    manual_effect: null,
});

/** ชุดที่ใช้อยู่ (ปรับเองแล้วไม่ตรงชุดไหน = null) */
export function currentSet(config: EffectsConfig) {
    if (config.manual_effect) return null;
    const same = (a: unknown, b: unknown): boolean =>
        a === b ||
        (!!a && !!b && typeof a === "object" && typeof b === "object" &&
            Object.entries(b).every(([k, v]) => same((a as Record<string, unknown>)[k], v)));
    return DECOR_SETS.find((set) => same(config, set.look))?.key ?? null;
}
