import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderReceipt } from "@/components/features/account/order-receipt";
import { AutoRefresh } from "@/components/features/game-topup/auto-refresh";
import { LineStickerRecommendations } from "@/components/features/line-stickers/line-sticker-recommendations";
import { ApiError } from "@/lib/api/client";
import { lineStickerApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";

export const metadata = { title: "สถานะส่งของขวัญ LINE", robots: { index: false } };

const labels: Record<string, string> = {
    queued: "ชำระเงินแล้ว กำลังเข้าคิวส่ง",
    processing: "กำลังส่งของขวัญเข้า LINE",
    review: "กำลังตรวจสอบผลการส่งกับผู้ให้บริการ",
    succeeded: "ส่งของขวัญเข้า LINE แล้ว",
    refunded: "ส่งไม่สำเร็จ คืนเงินเข้ากระเป๋าแล้ว",
};
const shopLabels = { stickershop: "สติกเกอร์ LINE", themeshop: "ธีม LINE", emojishop: "อิโมจิ LINE", melodyshop: "เมโลดี้ LINE" };

export default async function LineStickerOrder({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await requireActor(`/line-stickers/orders/${id}`);
    const order = await lineStickerApi.status(id).catch((error: unknown) => {
        if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
        throw error;
    });
    return (
        <div className="container-page space-y-5 py-8">
            <section className="mx-auto max-w-lg space-y-3 rounded-2xl border border-border bg-card p-5">
                <h1 className="text-2xl">สถานะส่ง{shopLabels[order.shop_id]}</h1>
                <p className="text-sm text-muted-foreground">คำสั่งซื้อ {order.order_no}</p>
                <p role="status" className="font-semibold text-primary">{labels[order.status]}</p>
                {order.note && <p className="text-sm text-muted-foreground">{order.note}</p>}
                {["queued", "processing", "review"].includes(order.status) && <AutoRefresh seconds={6} />}
                <Link href={`/account/orders/${id}`} className="text-sm text-primary hover:underline">ดูคำสั่งซื้อ</Link>
            </section>
            <Suspense fallback={null}>
                <OrderReceipt orderId={id} />
            </Suspense>
            {order.shop_id === "stickershop" && order.product_code && ["queued", "processing", "review", "succeeded"].includes(order.status) && (
                <LineStickerRecommendations productCode={order.product_code} />
            )}
        </div>
    );
}
