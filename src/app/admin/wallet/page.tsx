import Link from "next/link";

import { rejectTopupForm, reviewTopup, slipImageUrl } from "@/app/actions/admin";
import { ActionButton, ActionForm, SlipViewer } from "@/components/features/admin/controls";
import { AdminHeader, dt, flat, type SP, StatusBadge, thb } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "เติมเงินกระเป๋า" };
const TABS = [
    { v: "pending", l: "รอตรวจ" },
    { v: "approved", l: "อนุมัติแล้ว" },
    { v: "rejected", l: "ปฏิเสธ" },
] as const;

/** ลูกค้าเติมเงินด้วยสลิป → แอดมินตรวจยอดในบัญชีแล้วอนุมัติ = ยอดเข้ากระเป๋าทันที */
export default async function AdminWallet({ searchParams }: { searchParams: SP }) {
    await requireStaff("payments.manage");
    const sp = flat(await searchParams);
    const status = TABS.find((t) => t.v === sp.status)?.v ?? "pending";
    const rows = await adminApi.topups(status);
    return (
        <>
            <AdminHeader
                title="เติมเงินกระเป๋า"
                subtitle="ตรวจยอดเงินเข้าบัญชีให้ตรงกับสลิปก่อนอนุมัติ · อนุมัติแล้วยอดเข้ากระเป๋าลูกค้าทันที"
            />
            <nav aria-label="สถานะ" className="mb-4 flex gap-2">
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
            {rows.length === 0 && (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    ไม่มีรายการในสถานะนี้
                </p>
            )}
            <ul className="grid gap-4 lg:grid-cols-2">
                {rows.map((t) => (
                    <li key={t.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card shadow-sm p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                                href={`/admin/customers/${t.user.id}`}
                                className="font-medium text-primary hover:underline"
                            >
                                {t.user.display_name ?? t.user.customer_code}
                            </Link>
                            <StatusBadge value={t.status} />
                        </div>
                        <dl className="grid grid-cols-2 gap-1 text-sm">
                            <dt className="text-muted-foreground">ยอดที่แจ้งเติม</dt>
                            <dd className="text-lg font-semibold text-primary">{thb(t.amount_satang)}</dd>
                            <dt className="text-muted-foreground">ลูกค้า</dt>
                            <dd className="truncate">
                                {t.user.customer_code} · {t.user.email ?? "—"}
                            </dd>
                            <dt className="text-muted-foreground">ส่งเมื่อ</dt>
                            <dd>{dt(t.created_at)}</dd>
                            {t.note && (
                                <>
                                    <dt className="text-muted-foreground">หมายเหตุ</dt>
                                    <dd>{t.note}</dd>
                                </>
                            )}
                        </dl>
                        <SlipViewer getUrl={slipImageUrl.bind(null, t.storage_path)} />
                        {t.status === "pending" && (
                            <div className="flex flex-wrap items-start gap-3 border-t border-border pt-3">
                                <ActionButton
                                    action={reviewTopup.bind(null, t.id, "approve", undefined)}
                                    label="อนุมัติ"
                                    confirm={`ยืนยันเงินเข้า ${thb(t.amount_satang)}`}
                                    variant="default"
                                    done="อนุมัติแล้ว"
                                />
                                <ActionForm
                                    action={rejectTopupForm.bind(null, t.id)}
                                    submit="ปฏิเสธ"
                                    inline
                                    fields={[{ name: "note", label: "เหตุผล", placeholder: "ยอดไม่ตรง / สลิปซ้ำ" }]}
                                />
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}
