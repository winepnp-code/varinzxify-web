import "server-only";

import { notFound } from "next/navigation";

import { type ChannelKey, channelOn, topupClosed } from "@/lib/channels";
import { getSettings } from "@/lib/data";
import { type FeatureKey, isOn } from "@/lib/features";

/** หน้าของระบบที่แอดมินปิดไว้ → 404 */
export async function requireFeature(key: FeatureKey) {
    const settings = await getSettings();
    if (!isOn(settings.features, key)) notFound();
    return settings;
}

/** หน้าของช่องทางขายที่แอดมินปิดไว้ (เติมเงิน/เติมเกม/ฟอนต์) → 404 · ตั้งค่าที่ /admin/settings/channels */
export async function requireChannel(key: ChannelKey) {
    const settings = await getSettings();
    if (!channelOn(settings, key)) notFound();
    return settings;
}

/** หน้าหลังบ้านของระบบเติมเกม/wePAY → 404 ในร้านที่ไม่มีระบบนี้ (เว็บเช่า) */
export async function requireTopup() {
    if (topupClosed(await getSettings())) notFound();
}

/** หน้าที่มีเฉพาะร้านหลัก เช่น ออกคีย์ API ให้เว็บเช่า → 404 ในเว็บเช่า */
export async function requireMainShop() {
    if ((await getSettings()).rental) notFound();
}
