import type { Metadata } from "next";

import { TopupListPage } from "@/components/features/game-topup/topup-pages";

export const metadata: Metadata = { title: "เติมเงินมือถือ", alternates: { canonical: "/mobile" } };

// ช่องทาง "เติมเงินมือถือ" (เปิด/ปิดที่ /admin/settings/channels) → components/features/game-topup/topup-pages.tsx
export default async function Page({ searchParams }: { searchParams: Promise<{ focus?: string }> }) {
    return <TopupListPage page="mobile" focusSearch={(await searchParams).focus === "search"} />;
}
