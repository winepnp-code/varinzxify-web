import type { Metadata } from "next";

import { ChannelCatalog } from "@/components/features/channels/channel-catalog";

export const metadata: Metadata = { title: "เติมเกม", alternates: { canonical: "/games" } };

/** ช่องทางขาย "เติมเกม": สินค้าชนิด game (เปิด/ปิดที่ /admin/settings/channels) → components/features/channels */
export default async function GamesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    return <ChannelCatalog channel="games" searchParams={await searchParams} />;
}
