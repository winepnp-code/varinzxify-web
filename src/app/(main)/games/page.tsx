import type { Metadata } from "next";
import Link from "next/link";

import { ChannelCatalog } from "@/components/features/channels/channel-catalog";
import { GameGrid } from "@/components/features/game-topup/game-grid";
import { GameTabs } from "@/components/features/game-topup/game-tabs";
import { RobuxSpotlight } from "@/components/features/game-topup/robux-spotlight";
import { gameTopupApi } from "@/lib/api/endpoints";
import { robuxLink } from "@/lib/channels";
import { getSettings } from "@/lib/data";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "เติมเกม", alternates: { canonical: "/games" } };

/**
 * ช่องทางขาย "เติมเกม" (เปิด/ปิดที่ /admin/settings/channels)
 *   มีเกมที่นำเข้าจาก wePAY → หน้าเติมเกมโดยเฉพาะ (เลือกเกม → /games/[slug])
 *   ยังไม่มี หรือกด "ดูสินค้าเกมทั้งหมด" (?all=1) → แคตตาล็อกสินค้าชนิด game แบบเดิม
 * ข้อมูล: gameTopupApi.games() → API GET /game-topup/games (varinzxify-api/src/modules/game-topup)
 */
export default async function GamesPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    await requireChannel("games");
    const sp = await searchParams;
    const [games, settings] = await Promise.all([
        gameTopupApi.games().catch(() => ({ live: false, items: [] })),
        getSettings(),
    ]);
    // Robux แยกจากค่ายเกมอื่น: แท็บ + แบนเนอร์บนสุด (คนละระบบกับ wePAY → หน้า /games/robux) · โชว์เฉพาะตอนเปิดขาย
    const robux = robuxLink(settings) && (
        <>
            <GameTabs current="games" />
            {sp.all !== "1" && <RobuxSpotlight className="pt-4" />}
        </>
    );
    if (sp.all === "1" || games.items.length === 0)
        return (
            <>
                {robux && <div className="container-page">{robux}</div>}
                <ChannelCatalog channel="games" searchParams={sp} />
            </>
        );

    return (
        <div className="container-page pb-12">
            {robux}
            <header className="space-y-1 py-6">
                <p className="text-sm font-medium text-primary">Game Top-up</p>
                <h1 className="text-3xl">{robux ? "ค่ายเกมอื่น" : "เติมเกม"}</h1>
                <p className="text-sm text-muted-foreground">
                    เลือกเกม กรอก UID แล้วจ่ายด้วยยอดเงินในกระเป๋า ระบบเติมเข้าเกมให้อัตโนมัติ ·{" "}
                    <Link href="/games?all=1" className="text-primary hover:underline">
                        ดูสินค้าเกมทั้งหมด
                    </Link>
                </p>
                {!games.live && games.items.length > 0 && (
                    <p role="status" className="rounded-xl bg-pastel-peach px-4 py-2 text-sm text-warning">
                        เปิดให้สั่งเร็ว ๆ นี้ · ดูเกมและราคาได้ก่อน ระบบเติมอัตโนมัติกำลังเชื่อมต่อผู้ให้บริการ
                    </p>
                )}
            </header>
            <GameGrid games={games.items} focusSearch={sp.focus === "search"} />
        </div>
    );
}
