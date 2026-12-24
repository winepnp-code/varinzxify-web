import type { DiscordKind, DiscordProduct } from "@api/modules/discord-gifts/discord-gift-catalog";

export type { DiscordKind, DiscordProduct };

/** ชื่อหมวดของตกแต่ง Discord (key ตรงกับ DISCORD_KINDS ฝั่ง API) */
export const KIND_LABELS: Record<DiscordKind, string> = {
    bundle: "ชุดบันเดิล",
    decoration: "กรอบโปรไฟล์",
    effect: "เอฟเฟกต์โปรไฟล์",
    nameplate: "ป้ายชื่อ",
    frame: "กรอบนอก",
};

export const isKind = (value?: string): value is DiscordKind => Boolean(value && Object.hasOwn(KIND_LABELS, value));

/** กรอบโปรไฟล์: ไฟล์เดียวกันแบบขยับได้ (passthrough=true = APNG) */
export const animatedDecoration = (url: string) => url.replace("passthrough=false", "passthrough=true");

/** ป้ายชื่อ: วิดีโอขยับอยู่ข้างภาพนิ่ง (static.png → asset.webm) */
export const nameplateVideo = (url: string) => (url.endsWith("/static.png") ? url.replace(/static\.png$/, "asset.webm") : null);
