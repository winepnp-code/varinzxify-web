import type { Metadata } from "next";
import Link from "next/link";

import { TopupPanel } from "@/components/features/channels/topup-panel";
import { requireActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "เติมเงิน", alternates: { canonical: "/topup" } };

/**
 * ช่องทางขาย "เติมเงิน" (หน้าแยกจากหน้าบัญชี) — เปิด/ปิดที่ /admin/settings/channels
 * ปิดช่องทางนี้ หรือปิดระบบกระเป๋าเงิน → 404 (lib/channels.ts → channelOn)
 * เนื้อหาเดียวกับ /account/wallet/topup → components/features/channels/topup-panel.tsx
 */
export default async function TopupChannelPage() {
    await requireChannel("topup");
    await requireActor("/topup");

    return (
        <div className="container-page max-w-3xl pb-10">
            <header className="space-y-1 py-6">
                <p className="text-sm font-medium text-primary">Topup Wallet</p>
                <h1 className="text-3xl">เติมเงิน</h1>
                <p className="text-sm text-muted-foreground">
                    เติมเงินเข้ากระเป๋าแล้วใช้ซื้อสินค้าได้ทันที ·{" "}
                    <Link href="/account/wallet" className="text-primary hover:underline">
                        ดูประวัติเติมเงิน
                    </Link>
                </p>
            </header>
            <TopupPanel />
        </div>
    );
}
