import type { Metadata } from "next";

import { TopupPanel } from "@/components/features/channels/topup-panel";
import { requireActor } from "@/lib/auth";
import { requireFeature } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "เติมเงินเข้ากระเป๋า", robots: { index: false } };

export default async function WalletTopupMethodPage({ params }: { params: Promise<{ method: string }> }) {
    const { method } = await params;
    await requireFeature("wallet");
    await requireActor(`/account/wallet/topup/${encodeURIComponent(method)}`);
    return <TopupPanel basePath="/account/wallet/topup" method={method} />;
}
