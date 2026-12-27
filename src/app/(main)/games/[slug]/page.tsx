import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GameTopupForm } from "@/components/features/game-topup/game-topup-form";
import { ProviderArt } from "@/components/features/game-topup/provider-art";
import { ApiError } from "@/lib/api/client";
import { accountApi, gameTopupApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";

type P = { params: Promise<{ slug: string }> };

async function load(slug: string) {
    try {
        return await gameTopupApi.game(slug);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
    const { slug } = await params;
    const game = await gameTopupApi.game(slug).catch(() => null);
    return { title: game ? game.name : "เติมเกม", alternates: { canonical: `/games/${slug}` } };
}

/**
 * หน้าเติมเกมของเกมเดียว: เลือกแพ็กเกจ → กรอก UID (+ เซิร์ฟเวอร์) → ยืนยัน → จ่ายด้วยยอดเงิน
 * ข้อมูล: API GET /game-topup/games/:slug · สั่ง: orderGameTopup (app/actions/account.ts) → POST /game-topup/orders
 * สั่งสำเร็จ → /games/orders/[id] ติดตามสถานะ
 */
export default async function GameTopupPage({ params }: P) {
    await requireChannel("games");
    const { slug } = await params;
    const [game, actor] = await Promise.all([load(slug), getActor()]);
    // บิลต้องจ่ายที่ /bills/[slug] (ฟอร์มเลขอ้างอิง + ยอดบิล) — ฟอร์มเติมเกมรองรับแค่ uid/phone/none
    if (game.input === "bill") notFound();
    const balance = actor
        ? await accountApi
              .wallet()
              .then((w) => w.balance_satang)
              .catch(() => null)
        : null;

    return (
        <div className="container-page max-w-4xl pb-12">
            {/* ไอคอนแอปของเกม (app-icons.ts) · ไม่มีไอคอน = ภาพแบบเดิม */}
            <header className="flex items-center gap-4 py-6">
                <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-2xl sm:w-24">
                    <ProviderArt company={game.company_id} name={game.name} />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-medium text-primary">เติมเกม</p>
                    <h1 className="text-3xl">{game.name}</h1>
                    {game.description && <p className="text-sm text-muted-foreground">{game.description}</p>}
                </div>
            </header>
            {game.by_staff && (
                <p role="status" className="mb-5 rounded-xl bg-pastel-peach px-4 py-2 text-sm text-warning">
                    เกมนี้ทีมงานเติมให้เอง อาจใช้เวลานานกว่าการเติมอัตโนมัติ
                </p>
            )}
            <GameTopupForm
                game={{
                    slug: game.slug,
                    name: game.name,
                    live: game.live,
                    input: game.input,
                    servers: game.servers,
                    needsServer: game.needs_server,
                    uidHint: game.uid_hint,
                    byStaff: game.by_staff,
                    packages: game.packages,
                }}
                signedIn={Boolean(actor)}
                balanceSatang={balance}
            />
        </div>
    );
}
