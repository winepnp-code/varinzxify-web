import Link from "next/link";

import { runGameDeliveryQueue } from "@/app/actions/admin";
import { ActionButton } from "@/components/features/admin/controls";
import GameJobActions from "@/components/features/admin/game-job-actions";
import { AdminHeader, flat, type SP } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { requireTopup } from "@/lib/feature-guard";
import { playerRef } from "@/lib/player-ref";
import { formatTHB } from "@/lib/validators";

export const metadata = { title: "คิวเติมเกม" };

const STATUS = {
    queued: { label: "รอส่ง", tone: "lavender" },
    processing: { label: "รอผล", tone: "lavender" },
    review: { label: "ต้องตรวจสอบ", tone: "peach" },
    succeeded: { label: "สำเร็จ", tone: "mint" },
    refunded: { label: "คืนเงินแล้ว", tone: "pink" },
} as const;

/**
 * คิวเติมเกม (สิทธิ์ orders.manage) — ข้อมูล API GET /admin/game-delivery (orders/game-delivery.ts)
 *   งาน "ต้องตรวจสอบ": ลองใหม่ (dest_ref เดิม wePAY ไม่ตัดเงินซ้ำ) / ยืนยันสำเร็จ / คืนเงินเข้ากระเป๋า
 *   ปุ่ม → components/features/admin/game-job-actions.tsx → API POST /admin/game-topup/jobs/:item
 *   ตั้งค่า/นำเข้าเกม → /admin/game-topup
 */
export default async function GameDeliveryPage({ searchParams }: { searchParams: SP }) {
    await requireStaff("orders.manage");
    await requireTopup();
    const recent = flat(await searchParams).tab === "done";
    const { mockEnabled, live, jobs } = await adminApi.gameDeliveryQueue(recent);
    return (
        <>
            <AdminHeader
                title="คิวเติมเกม"
                subtitle={live ? "เชื่อม wePAY และเปิดขายจริงอยู่" : "ยังไม่เปิดขายจริง — ตั้งค่าที่หน้าเติมเกม (wePAY)"}
                actions={
                    <div className="flex items-center gap-3">
                        <Link href="/admin/game-topup" className="text-sm text-primary hover:underline">
                            ตั้งค่า wePAY →
                        </Link>
                        {(mockEnabled || live) && <ActionButton action={runGameDeliveryQueue} label="ประมวลผลคิวตอนนี้" />}
                    </div>
                }
            />
            <nav aria-label="แท็บ" className="mb-4 flex gap-2">
                {[
                    ["", "กำลังดำเนินการ / ต้องตรวจ"],
                    ["done", "จบล่าสุด"],
                ].map(([tab, label]) => (
                    <Link
                        key={tab}
                        href={tab ? `/admin/game-delivery?tab=${tab}` : "/admin/game-delivery"}
                        aria-current={(tab === "done") === recent ? "page" : undefined}
                        className="rounded-full border border-border px-4 py-1.5 text-sm aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
                    >
                        {label}
                    </Link>
                ))}
            </nav>
            <div className="divide-y divide-border rounded-2xl border border-border bg-card shadow-sm px-4">
                {jobs.length === 0 && <p className="py-4 text-sm text-muted-foreground">ไม่มีรายการ</p>}
                {jobs.map((job) => {
                    const s = STATUS[job.status];
                    return (
                        <article key={job.order_item_id} className="space-y-1.5 py-4 text-sm">
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    className="font-medium text-primary hover:underline"
                                    href={`/admin/orders/${job.item.order.id}`}
                                >
                                    {job.item.order.order_no}
                                </Link>
                                <Badge tone={s.tone}>
                                    {job.route === "seller" && job.status === "review" ? "รอเติมผ่านเซลล์" : s.label}
                                </Badge>
                                <span className="text-muted-foreground">
                                    {formatTHB(job.item.unit_price_satang)} · ตรวจ {job.attempts} ครั้ง ·{" "}
                                    {new Date(job.updated_at).toLocaleString("th-TH")}
                                </span>
                            </div>
                            <p>
                                {job.item.provider_sku}
                                {playerRef(job.item.player_uid) && ` · ${playerRef(job.item.player_uid)}`}
                                {job.item.player_server ? ` · ${job.item.player_server}` : ""}
                            </p>
                            <p className="break-all text-xs text-muted-foreground">
                                dest_ref {job.dest_ref ?? "-"} · {job.route === "seller" ? "เซลล์ Garena" : `wePAY txn ${job.provider_reference ?? "-"}`}
                                {job.refunded_satang ? ` · คืน ${formatTHB(job.refunded_satang)}` : ""}
                            </p>
                            {(job.review_reason || job.provider_note) && (
                                <p className="text-muted-foreground">{job.review_reason ?? job.provider_note}</p>
                            )}
                            {job.status === "review" && <GameJobActions item={job.order_item_id} seller={job.route === "seller"} />}
                        </article>
                    );
                })}
            </div>
        </>
    );
}
