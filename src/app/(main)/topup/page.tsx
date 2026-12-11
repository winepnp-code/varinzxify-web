import type { Metadata } from "next";

import { TopupPanel } from "@/components/features/channels/topup-panel";
import { requireActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "เติมเงิน", alternates: { canonical: "/topup" } };

/**
 * ช่องทางขาย "เติมเงิน" (หน้าแยกจากหน้าบัญชี) — เปิด/ปิดที่ /admin/settings/channels
 * ปิดช่องทางนี้ หรือปิดระบบกระเป๋าเงิน → 404 (lib/channels.ts → channelOn)
 * เนื้อหาเดียวกับ /account/wallet/topup → components/features/channels/topup-panel.tsx
 */
export default async function TopupChannelPage({ searchParams }: { searchParams: Promise<{ charge?: string }> }) {
    await requireChannel("topup");
    await requireActor("/topup");
    const { charge } = await searchParams;

    return (
        <div className="container-page max-w-5xl pb-10 pt-6 sm:pt-8">
            <TopupPanel basePath="/topup" charge={charge} />
        </div>
    );
}
