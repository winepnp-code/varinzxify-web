import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AutoRefresh } from "@/components/features/game-topup/auto-refresh";
import { buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { discordGiftApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";

const labels = { queued: "เข้าคิวจัดส่งแล้ว", processing: "กำลังจัดส่ง", review: "ทีมงานกำลังตรวจสอบ",
    succeeded: "ได้รับ Discord Gift แล้ว", refunded: "คืนเงินเข้ากระเป๋าแล้ว" };

export default async function DiscordGiftOrderPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!await getActor()) redirect(`/login?next=${encodeURIComponent(`/discord-gifts/orders/${id}`)}`);
    const order = await discordGiftApi.order(id).catch(error => {
        if (error instanceof ApiError && error.status === 404) notFound();
        throw error;
    });
    return <section className="container-page max-w-2xl space-y-4 py-8">
        <h1 className="text-2xl">Discord Gift · {order.order_no}</h1>
        <p role="status" className="rounded-xl border border-border bg-card p-4">{labels[order.status]}</p>
        {order.gift_url && <a href={order.gift_url} target="_blank" rel="noreferrer" className={buttonVariants()}>เปิดลิงก์รับของขวัญ</a>}
        {(order.status === "queued" || order.status === "processing") && <AutoRefresh seconds={15} />}
        <div><Link href={`/account/orders/${id}`} className="text-primary hover:underline">ดูรายละเอียดคำสั่งซื้อ</Link></div>
    </section>;
}
