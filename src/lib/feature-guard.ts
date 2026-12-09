import "server-only";

import { notFound } from "next/navigation";

import { type ChannelKey, channelOn } from "@/lib/channels";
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
