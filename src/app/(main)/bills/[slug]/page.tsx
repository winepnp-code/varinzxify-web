import type { Metadata } from "next";

import { TopupItemPage } from "@/components/features/game-topup/topup-pages";
import { gameTopupApi } from "@/lib/api/endpoints";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
    const { slug } = await params;
    const item = await gameTopupApi.game(slug).catch(() => null);
    return { title: item ? item.name : "จ่ายบิล", alternates: { canonical: `/bills/${slug}` } };
}

// หน้าบิลเดียว: กรอกเลขอ้างอิง + ยอดบิล → จ่าย → /games/orders/[id] (topup-pages.tsx → bill-pay-form.tsx)
export default async function Page({ params }: P) {
    const { slug } = await params;
    return <TopupItemPage page="bills" slug={slug} />;
}
