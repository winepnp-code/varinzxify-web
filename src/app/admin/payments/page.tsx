import Link from "next/link";

import { rejectSlipForm, reviewSlip, slipImageUrl } from "@/app/actions/admin";
import { ActionButton, ActionForm, SlipViewer } from "@/components/features/admin/controls";
import { AdminHeader, dt, flat, type SP, StatusBadge, thb } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ตรวจสลิป" };
const TABS = [
    { v: "pending", l: "รอตรวจ" },
    { v: "approved", l: "อนุมัติแล้ว" },
    { v: "rejected", l: "ปฏิเสธ" },
] as const;

export default async function AdminPayments({ searchParams }: { searchParams: SP }) {
    await requireStaff("payments.manage");
    const sp = flat(await searchParams);
    const status = TABS.find((t) => t.v === sp.status)?.v ?? "pending";
    const slips = await adminApi.slips(status);
    return (
        <>
            <AdminHeader
                title="ชำระเงินและตรวจสลิป"
                subtitle="สลิปที่ระบบตรวจอัตโนมัติไม่ผ่านหรือไม่แน่ใจจะมาอยู่ที่นี่ · คืนเงินได้จากหน้าคำสั่งซื้อ"
            />
            <nav aria-label="สถานะสลิป" className="mb-4 flex gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t.v}
                        href={`?status=${t.v}`}
                        aria-current={t.v === status ? "page" : undefined}
                        className="rounded-full border border-border px-4 py-2 text-sm aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                    >
                        {t.l}
                    </Link>
                ))}
            </nav>
            {slips.length === 0 && (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    ไม่มีสลิปในสถานะนี้
                </p>
            )}
            <ul className="grid gap-4 lg:grid-cols-2">
                {slips.map((s) => {
                    const mismatch =
                        s.verified_amount_satang !== null && s.verified_amount_satang !== s.payment.amount_satang;
                    return (
                        <li key={s.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card shadow-sm p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Link
                                    href={`/admin/orders/${s.payment.order.id}`}
                                    className="font-medium text-primary hover:underline"
                                >
                                    {s.payment.order.order_no}
                                </Link>
                                <StatusBadge value={s.status} />
                            </div>
                            <dl className="grid grid-cols-2 gap-1 text-sm">
                                <dt className="text-muted-foreground">ยอดที่ต้องชำระ</dt>
                                <dd>{thb(s.payment.amount_satang)}</dd>
                                <dt className="text-muted-foreground">ยอดในสลิป</dt>
                                <dd className={mismatch ? "font-medium text-destructive" : undefined}>
                                    {thb(s.verified_amount_satang ?? s.declared_amount_satang)}
                                    {s.verified_amount_satang === null && " (ลูกค้าแจ้ง)"}
                                </dd>
                                <dt className="text-muted-foreground">ผลตรวจอัตโนมัติ</dt>
                                <dd>{s.review_reason ?? (s.verify_provider ? "ผ่าน" : "ไม่ได้ตรวจ")}</dd>
                                <dt className="text-muted-foreground">ส่งเมื่อ</dt>
                                <dd>{dt(s.created_at)}</dd>
                                <dt className="text-muted-foreground">ลูกค้า</dt>
                                <dd className="truncate">{s.payment.order.email}</dd>
                            </dl>
                            <SlipViewer getUrl={slipImageUrl.bind(null, s.storage_path)} />
                            {s.status === "pending" && (
                                <div className="flex flex-wrap items-start gap-3 border-t border-border pt-3">
                                    <ActionButton
                                        action={reviewSlip.bind(null, s.id, "approve", undefined)}
                                        label="อนุมัติ"
                                        confirm="ยืนยันว่าเงินเข้าบัญชีแล้ว"
                                        variant="default"
                                        done="ยืนยันชำระเงินและส่งของแล้ว"
                                    />
                                    <ActionForm
                                        action={rejectSlipForm.bind(null, s.id)}
                                        submit="ปฏิเสธ"
                                        done="ปฏิเสธแล้ว"
                                        inline
                                        fields={[
                                            { name: "note", label: "เหตุผล (แจ้งลูกค้า)", placeholder: "ยอดไม่ตรง / สลิปซ้ำ" },
                                        ]}
                                    />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </>
    );
}
