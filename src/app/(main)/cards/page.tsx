import type { Metadata } from "next";

import { TopupListPage } from "@/components/features/game-topup/topup-pages";

export const metadata: Metadata = { title: "บัตรเงินสด/บัตรเกม", alternates: { canonical: "/cards" } };

// ช่องทาง "บัตรเงินสด/บัตรเกม" (เปิด/ปิดที่ /admin/settings/channels) → components/features/game-topup/topup-pages.tsx
export default async function Page({ searchParams }: { searchParams: Promise<{ focus?: string }> }) {
    return <TopupListPage page="cards" focusSearch={(await searchParams).focus === "search"} />;
}
