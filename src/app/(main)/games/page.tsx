import type { Metadata } from "next";
import Link from "next/link";

import { ChannelCatalog } from "@/components/features/channels/channel-catalog";
import { GameGrid } from "@/components/features/game-topup/game-grid";
import { GameTabs } from "@/components/features/game-topup/game-tabs";
import { gameTopupApi, robuxApi } from "@/lib/api/endpoints";
import { robuxOn } from "@/lib/channels";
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
    // Robux ส่งผ่าน FluxGate คนละระบบกับ wePAY → มีแท็บของตัวเอง และเป็นการ์ดแรกในเกมทั้งหมด (กดแล้วไป /games/robux) · เฉพาะตอนเปิดขาย
    const robux = robuxOn(settings) ? await robuxApi.shop().catch(() => null) : null;
    const items = [
        ...(robux?.live && robux.packages.length
            ? [{ company_id: "ROBLOX", slug: "robux", name: robux.name, image: null,
                from_satang: Math.min(...robux.packages.map((p) => p.price_satang)), packages: robux.packages.length }]
            : []),
        ...games.items,
    ];
    const tabs = robuxOn(settings) && <GameTabs current="games" />;
    if (sp.all === "1" || items.length === 0)
        return (
            <>
                {tabs && <div className="container-page">{tabs}</div>}
                <ChannelCatalog channel="games" searchParams={sp} />
            </>
        );

    return (
        <div className="container-page pb-12">
            {tabs}
            <header className="space-y-1 py-6">
                <p className="text-sm font-medium text-primary">Game Top-up</p>
                <h1 className="text-3xl">เติมเกม</h1>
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
            <GameGrid games={items} focusSearch={sp.focus === "search"} />
        </div>
    );
}
