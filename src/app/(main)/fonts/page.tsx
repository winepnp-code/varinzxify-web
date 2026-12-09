import type { Metadata } from "next";

import { ChannelCatalog } from "@/components/features/channels/channel-catalog";

export const metadata: Metadata = { title: "ฟอนต์", alternates: { canonical: "/fonts" } };

/** ช่องทางขาย "ขายฟอนต์": สินค้าชนิด font (เปิด/ปิดที่ /admin/settings/channels) → components/features/channels */
export default async function FontsPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    return <ChannelCatalog channel="fonts" searchParams={await searchParams} />;
}
