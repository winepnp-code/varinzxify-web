import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderReceipt } from "@/components/features/account/order-receipt";
import { DiscordThumb } from "@/components/features/discord-gifts/discord-art";
import { isKind, KIND_LABELS } from "@/components/features/discord-gifts/kinds";
import { AutoRefresh } from "@/components/features/game-topup/auto-refresh";
import { buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { ApiError } from "@/lib/api/client";
import { discordGiftApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";

export const metadata = { title: "สถานะ Discord Gift", robots: { index: false } };

const labels = { queued: "ชำระเงินแล้ว กำลังเข้าคิวส่ง", processing: "กำลังเตรียมลิงก์ของขวัญ ปกติใช้เวลา 1–2 นาที", review: "ใช้เวลานานกว่าปกติ ทีมงานกำลังตรวจสอบ",
    succeeded: "ลิงก์ของขวัญพร้อมแล้ว", refunded: "ส่งไม่สำเร็จ คืนเงินเข้ากระเป๋าแล้ว" };

/** สถานะออเดอร์ Discord · ทุกครั้งที่โหลด API จะถามผลจากผู้ให้บริการให้ (app/api/v1/discord-gifts/orders/[id]) */
export default async function DiscordGiftOrderPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await requireActor(`/discord-gifts/orders/${id}`);
    const order = await discordGiftApi.order(id).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) notFound();
        throw error;
    });
    const kind = order.product && isKind(order.product.kind) ? order.product.kind : null;
    return (
        <div className="container-page space-y-6 py-8">
            <section className="mx-auto max-w-lg space-y-4 rounded-2xl border border-border bg-card p-5">
                <h1 className="text-2xl">ของตกแต่ง Discord</h1>
                <p className="text-sm text-muted-foreground">คำสั่งซื้อ {order.order_no}</p>
                {order.product && kind && (
                    <div className="flex items-center gap-3">
                        <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted"><DiscordThumb kind={kind} image={order.product.image_url} /></span>
                        <span className="min-w-0">
                            <span className="block text-xs text-muted-foreground">{KIND_LABELS[kind]}</span>
                            <span className="block break-words font-semibold">{order.product.name}</span>
                        </span>
                    </div>
                )}
                <p role="status" className="font-semibold text-primary">{labels[order.status]}</p>
                {order.note && <p className="text-sm text-muted-foreground">{order.note}</p>}
                {order.gift_url && (
                    <div className="space-y-3 rounded-xl bg-muted p-4">
                        <p className="break-all text-sm font-medium">{order.gift_url}</p>
                        <div className="flex flex-wrap gap-2">
                            <a href={order.gift_url} target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm" })}>กดรับของขวัญ <ExternalLink aria-hidden="true" /></a>
                            <CopyButton text={order.gift_url} label="คัดลอกลิงก์ของขวัญ" done="คัดลอกลิงก์แล้ว" />
                        </div>
                        <p className="text-xs text-muted-foreground">เข้าบัญชี Discord ที่ต้องการก่อนกดรับ และควรรับภายใน 48 ชั่วโมง ลิงก์ใช้ได้ครั้งเดียว อย่าส่งให้คนอื่นถ้าจะใช้เอง</p>
                    </div>
                )}
                {(order.status === "queued" || order.status === "processing") && <AutoRefresh seconds={8} />}
                {order.status === "review" && <AutoRefresh seconds={60} />}
                <div className="flex flex-wrap gap-4 text-sm">
                    <Link href={`/account/orders/${id}`} className="text-primary hover:underline">ดูคำสั่งซื้อ</Link>
                    <Link href="/discord-gifts" className="text-primary hover:underline">เลือกของตกแต่งต่อ</Link>
                </div>
            </section>
            <Suspense fallback={null}>
                <OrderReceipt orderId={id} />
            </Suspense>
        </div>
    );
}
