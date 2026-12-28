import type { Metadata } from "next";
import Link from "next/link";

import { ChannelCatalog } from "@/components/features/channels/channel-catalog";
import { GameGrid } from "@/components/features/game-topup/game-grid";
import { GamesBanner } from "@/components/features/game-topup/game-hero";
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
        // wePAY ส่งเกมที่ยังไม่มีเรทมาเป็นแพ็กเกจ "0 บาท" (ขายไม่ได้) → ไม่แสดงจนกว่าจะมีราคาจริง
        ...games.items.filter((g) => g.from_satang !== null && g.from_satang >= 100),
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
            <GamesBanner companies={items.map((g) => g.company_id)}>
                <h1 className="text-2xl font-semibold sm:text-3xl">เติมเกม</h1>
                <p className="text-sm">เลือกเกม กรอก UID จ่ายด้วยยอดเงินในกระเป๋า</p>
                <Link href="/games?all=1" className="inline-block text-sm underline underline-offset-4">
                    ดูสินค้าเกมทั้งหมด
                </Link>
            </GamesBanner>
            {!games.live && games.items.length > 0 && (
                <p role="status" className="mb-4 rounded-xl bg-pastel-peach px-4 py-2 text-sm text-warning">
                    เปิดให้สั่งเร็ว ๆ นี้ · ดูเกมและราคาได้ก่อน ระบบเติมอัตโนมัติกำลังเชื่อมต่อผู้ให้บริการ
                </p>
            )}
            <GameGrid games={items} focusSearch={sp.focus === "search"} />
        </div>
    );
}
