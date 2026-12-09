import type { Metadata } from "next";

import { TopupItemPage } from "@/components/features/game-topup/topup-pages";
import { gameTopupApi } from "@/lib/api/endpoints";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
    const { slug } = await params;
    const item = await gameTopupApi.game(slug).catch(() => null);
    return { title: item ? item.name : "เติมเงินมือถือ", alternates: { canonical: `/mobile/${slug}` } };
}

// หน้าค่ายเดียวของ "เติมเงินมือถือ": เลือกยอด → สั่ง → /games/orders/[id] (topup-pages.tsx)
export default async function Page({ params }: P) {
    const { slug } = await params;
    return <TopupItemPage page="mobile" slug={slug} />;
}
