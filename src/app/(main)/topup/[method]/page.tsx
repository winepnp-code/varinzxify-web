import type { Metadata } from "next";

import { TopupPanel } from "@/components/features/channels/topup-panel";
import { requireActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "เติมเงิน", robots: { index: false } };

export default async function TopupMethodPage({ params }: { params: Promise<{ method: string }> }) {
    const { method } = await params;
    await requireChannel("topup");
    await requireActor(`/topup/${encodeURIComponent(method)}`);
    return (
        <div className="container-page max-w-3xl py-8">
            <TopupPanel basePath="/topup" method={method} />
        </div>
    );
}
