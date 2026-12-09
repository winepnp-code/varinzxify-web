import Link from "next/link";

import { runGameDeliveryQueue } from "@/app/actions/admin";
import { ActionButton } from "@/components/features/admin/controls";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "คิวเติมเกม" };

const STATUS = { queued: "รอส่ง", processing: "รอผล", review: "ต้องตรวจสอบ" };

export default async function GameDeliveryPage() {
    await requireStaff("orders.manage");
    const { mockEnabled, jobs } = await adminApi.gameDeliveryQueue();
    return (
        <>
            <AdminHeader
                title="คิวเติมเกม"
                actions={
                    mockEnabled ? <ActionButton action={runGameDeliveryQueue} label="ประมวลผลคิวจำลอง" /> : undefined
                }
            />
            <div className="divide-y divide-border rounded-xl border border-border bg-card px-4">
                {jobs.length === 0 && <p className="py-4 text-sm text-muted-foreground">ไม่มีรายการรอเติมเกมหรือตรวจสอบ</p>}
                {jobs.map((job) => (
                    <article key={job.order_item_id} className="space-y-1 py-4 text-sm">
                        <Link
                            className="font-medium text-primary hover:underline"
                            href={`/admin/orders/${job.item.order.id}`}
                        >
                            {job.item.order.order_no}
                        </Link>
                        <p>
                            {STATUS[job.status]} · ตรวจ {job.attempts} ครั้ง
                        </p>
                        {job.provider_reference && (
                            <p className="break-all text-muted-foreground">{job.provider_reference}</p>
                        )}
                        {job.review_reason && <p className="text-muted-foreground">{job.review_reason}</p>}
                    </article>
                ))}
            </div>
        </>
    );
}
