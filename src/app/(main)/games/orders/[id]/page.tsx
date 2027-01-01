import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderReceipt } from "@/components/features/account/order-receipt";
import { AutoRefresh } from "@/components/features/game-topup/auto-refresh";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { gameTopupApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { playerRef } from "@/lib/player-ref";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

export const metadata: Metadata = { title: "สถานะรายการ", robots: { index: false } };

type P = { params: Promise<{ id: string }> };

// สถานะงานเติมเกม (game_delivery_jobs.status) → ข้อความให้ลูกค้า
const STATUS = {
    queued: { label: "กำลังส่งรายการ", tone: "lavender", hint: "ระบบกำลังส่งรายการให้ผู้ให้บริการ" },
    processing: { label: "กำลังเติม", tone: "lavender", hint: "ปกติเข้าเกมภายใน 1–5 นาที หน้านี้อัปเดตเอง" },
    review: { label: "ทีมงานกำลังตรวจสอบ", tone: "peach", hint: "ยังไม่ได้รับผลจากผู้ให้บริการ ทีมงานจะตรวจและแจ้งผลให้" },
    succeeded: { label: "เติมสำเร็จ", tone: "mint", hint: "เข้าเกมเพื่อตรวจสอบได้เลย" },
    refunded: { label: "ไม่สำเร็จ · คืนเงินแล้ว", tone: "pink", hint: "คืนเงินเข้ากระเป๋าแล้ว ตรวจ UID แล้วสั่งใหม่ได้" },
} as const;
// รายการที่ทีมงานเติมผ่านเซลล์ Garena (by_staff): review = รอทีมงานเติม ไม่ใช่มีปัญหา
const BY_STAFF = { label: "ทีมงานกำลังเติม", tone: "lavender", hint: "ทีมงานเติมให้เอง เติมเสร็จแล้วจะแจ้งเตือนในเว็บ" } as const;
const FINAL = new Set(["succeeded", "refunded"]);

/**
 * ติดตามสถานะเติมเกม (หลังสั่งจาก /games/[slug])
 * ข้อมูล: API GET /game-topup/orders/:id (เจ้าของเท่านั้น คนอื่น = ไม่พบ)
 * ยังไม่จบ → AutoRefresh โหลดใหม่ทุก 5 วินาที (รอทีมงานเติมผ่านเซลล์ = ทุก 30 วินาที)
 */
export default async function GameOrderPage({ params }: P) {
    const { id } = await params;
    await requireActor(`/games/orders/${id}`);
    const order = await gameTopupApi.status(id).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    });
    const running = order.items.some((i) => !FINAL.has(i.status) && i.status !== "review");
    // รอทีมงานเติมผ่านเซลล์: ใช้เวลานานกว่า → โหลดใหม่ห่างขึ้น
    const waitingStaff = order.items.some((i) => i.by_staff && i.status === "review");

    return (
        <div className="container-page max-w-2xl space-y-6 py-8">
            {running ? <AutoRefresh seconds={5} /> : waitingStaff && <AutoRefresh seconds={30} />}
            <header className="space-y-1">
                <p className="text-sm font-medium text-primary">คำสั่งซื้อ {order.order_no}</p>
                <h1 className="text-3xl">สถานะรายการ</h1>
                <p className="text-sm text-muted-foreground">
                    ยอดชำระ {formatTHB(order.amount_satang)} (หักจากยอดเงินในกระเป๋า)
                </p>
            </header>
            <ul className="space-y-3">
                {order.items.map((item, n) => {
                    const s =
                        item.by_staff && item.status === "review"
                            ? BY_STAFF
                            : (STATUS[item.status as keyof typeof STATUS] ?? STATUS.queued);
                    return (
                        <li
                            key={n}
                            className="space-y-2 rounded-2xl border border-border bg-card p-4"
                            aria-live="polite"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-medium">{item.name}</p>
                                <Badge tone={s.tone}>{s.label}</Badge>
                            </div>
                            {/* บัตร (player_uid = "CARD") ไม่มี UID · มือถือ = เบอร์ · บิล = เลขอ้างอิง + ยอดบิล */}
                            {item.player_uid !== "CARD" && (
                                <p className="text-sm text-muted-foreground">
                                    {item.bill_amount_satang
                                        ? `เลขอ้างอิง ${item.player_uid} · ยอดบิล ${formatTHB(item.bill_amount_satang)}`
                                        : playerRef(item.player_uid)}
                                    {item.player_server ? ` · ${item.player_server}` : ""}
                                </p>
                            )}
                            <p className="text-sm">
                                {item.player_uid === "CARD" && item.status === "succeeded"
                                    ? "ออกบัตรสำเร็จ กด \"ดูรายละเอียดคำสั่งซื้อ\" เพื่อดูรหัสบัตร"
                                    : s.hint}
                                {item.refunded_satang ? ` (${formatTHB(item.refunded_satang)})` : ""}
                            </p>
                        </li>
                    );
                })}
            </ul>
            <Suspense fallback={null}>
                <OrderReceipt orderId={order.order_id} />
            </Suspense>
            <div className="flex flex-wrap gap-2">
                <Link href="/games" className={cn(buttonVariants({ variant: "soft" }))}>
                    สั่งรายการอื่น
                </Link>
                <Link href={`/account/orders/${order.order_id}`} className={cn(buttonVariants({ variant: "ghost" }))}>
                    ดูรายละเอียดคำสั่งซื้อ
                </Link>
            </div>
        </div>
    );
}
