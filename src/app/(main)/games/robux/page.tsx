import type { Metadata } from "next";

import { GAME_HERO, GameHeroArt } from "@/components/features/game-topup/game-hero";
import { GameTabs } from "@/components/features/game-topup/game-tabs";
import { RobuxForm } from "@/components/features/game-topup/robux-form";
import { accountApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";
import { robuxShop } from "@/lib/robux-shop";

export const metadata: Metadata = { title: "เติม Robux", alternates: { canonical: "/games/robux" } };

/**
 * หน้าขาย Robux: เลือกแพ็กเกจ → ตรวจชื่อผู้ใช้ Roblox → จ่ายด้วยยอดเงิน → /games/orders/[id]
 * ข้อมูล: API GET /robux (varinzxify-api/src/modules/robux) · ตั้งแพ็กเกจ/เปิดขายที่ /admin/robux
 *   ยังไม่เปิดขาย = ดูแพ็กเกจและราคาได้ แต่สั่งซื้อไม่ได้ (lib/robux-shop.ts)
 */
export default async function RobuxPage({ searchParams }: { searchParams: Promise<{ robux?: string | string[] }> }) {
    await requireChannel("games");
    const [shop, actor, { robux }] = await Promise.all([robuxShop(), getActor(), searchParams]);
    const balance = actor
        ? await accountApi
              .wallet()
              .then((w) => w.balance_satang)
              .catch(() => null)
        : null;

    return (
        <div className="container-page max-w-4xl pb-12">
            <GameTabs current="robux" />
            <header className={GAME_HERO}>
                <GameHeroArt company="ROBLOX" name={shop.name} />
                <div className="space-y-1">
                    <p className="text-sm font-medium text-primary">เติมเกม</p>
                    <h1 className="text-2xl sm:text-3xl">{shop.name}</h1>
                    {shop.description && <p className="text-sm text-muted-foreground">{shop.description}</p>}
                </div>
            </header>
            {shop.soon && (
                <p role="status" className="mb-4 rounded-xl bg-pastel-peach px-4 py-2 text-sm text-warning">
                    เปิดให้สั่งเร็ว ๆ นี้ · ดูแพ็กเกจและราคาได้ก่อน ราคาอาจเปลี่ยนเมื่อเปิดขายจริง
                </p>
            )}
            <RobuxForm live={shop.live} packages={shop.packages} signedIn={Boolean(actor)} balanceSatang={balance} initial={Number(robux)} />
        </div>
    );
}
