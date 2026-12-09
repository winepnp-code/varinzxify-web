import type { Metadata } from "next";
import Link from "next/link";

import { TopupPanel } from "@/components/features/channels/topup-panel";
import { requireActor } from "@/lib/auth";
import { requireFeature } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "เติมเงินเข้ากระเป๋า", robots: { index: false } };

/**
 * เติมเงินในหน้าบัญชี (+ หน้าที่ผู้ให้บริการชำระเงินพากลับมา ?charge=)
 * เนื้อหาใช้ร่วมกับหน้า /topup → components/features/channels/topup-panel.tsx
 */
export default async function TopupPage({ searchParams }: { searchParams: Promise<{ charge?: string }> }) {
    await requireFeature("wallet");
    await requireActor("/account/wallet/topup");
    const { charge } = await searchParams;

    return (
        <div className="space-y-5">
            <header className="space-y-2">
                <Link href="/account/wallet" className="text-sm text-primary hover:underline">
                    กลับกระเป๋าเงิน
                </Link>
                <h1 className="text-3xl">เติมเงินเข้ากระเป๋า</h1>
            </header>
            <TopupPanel charge={charge} />
        </div>
    );
}
