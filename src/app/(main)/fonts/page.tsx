import type { Metadata } from "next";

import { FontStore } from "@/components/features/fonts/font-store";
import { fontApi } from "@/lib/api/endpoints";
import { demoMode } from "@/lib/data";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = {
    title: "ร้านฟอนต์",
    description: "ฟอนต์ลายมือภาษาไทย ทดลองพิมพ์ฟรี ซื้อแล้วโหลดได้ทันทีพร้อมใบรับรองสิทธิ์การใช้งาน",
    alternates: { canonical: "/fonts" },
};

/**
 * ช่องทางขาย "ขายฟอนต์" (เปิด/ปิดที่ /admin/settings/channels) → components/features/fonts/font-store.tsx
 * ข้อมูล: API GET /fonts/home (varinzxify-api/src/modules/fonts)
 */
export default async function FontsPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    await requireChannel("fonts");
    const sp = await searchParams;
    const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
    // โหมดตัวอย่าง (ไม่มี API) → ร้านว่าง
    const data = demoMode ? { families: [], tags: [], fonts: [], tiers: [], deals: [], flash_sale_ends_at: null, banners: [] } : await fontApi.home();
    return (
        <FontStore
            data={data}
            initial={{ family: one("family"), tag: one("tag"), q: one("q") }}
            focusSearch={one("focus") === "search"}
        />
    );
}
