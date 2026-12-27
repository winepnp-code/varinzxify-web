import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GameTabs } from "@/components/features/game-topup/game-tabs";
import { ProviderArt } from "@/components/features/game-topup/provider-art";
import { RobuxForm } from "@/components/features/game-topup/robux-form";
import { accountApi, robuxApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "เติม Robux", alternates: { canonical: "/games/robux" } };

/**
 * หน้าขาย Robux: เลือกแพ็กเกจ → ตรวจชื่อผู้ใช้ Roblox → จ่ายด้วยยอดเงิน → /games/orders/[id]
 * ข้อมูล: API GET /robux (varinzxify-api/src/modules/robux) · ตั้งแพ็กเกจ/เปิดขายที่ /admin/robux
 */
export default async function RobuxPage({ searchParams }: { searchParams: Promise<{ robux?: string | string[] }> }) {
    await requireChannel("games");
    const [shop, actor, { robux }] = await Promise.all([robuxApi.shop(), getActor(), searchParams]);
    if (!shop.packages.length) notFound();
    const balance = actor
        ? await accountApi
              .wallet()
              .then((w) => w.balance_satang)
              .catch(() => null)
        : null;

    return (
        <div className="container-page max-w-4xl pb-12">
            <GameTabs current="robux" />
            <header className="flex items-center gap-4 py-6">
                <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-2xl sm:w-24">
                    <ProviderArt company="ROBLOX" name={shop.name} />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-medium text-primary">เติมเกม</p>
                    <h1 className="text-3xl">{shop.name}</h1>
                    {shop.description && <p className="text-sm text-muted-foreground">{shop.description}</p>}
                </div>
            </header>
            <RobuxForm live={shop.live} packages={shop.packages} signedIn={Boolean(actor)} balanceSatang={balance} initial={Number(robux)} />
        </div>
    );
}
