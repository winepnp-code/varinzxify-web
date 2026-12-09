import "server-only";

import { notFound } from "next/navigation";

import { getSettings } from "@/lib/data";
import { type FeatureKey, isOn } from "@/lib/features";

/** หน้าของระบบที่แอดมินปิดไว้ → 404 */
export async function requireFeature(key: FeatureKey) {
    const settings = await getSettings();
    if (!isOn(settings.features, key)) notFound();
    return settings;
}
