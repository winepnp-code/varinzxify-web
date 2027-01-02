import Link from "next/link";

import { approveBankCredit, rejectTopupForm, reviewCreditQr, reviewTopup, slipImageUrl } from "@/app/actions/admin";
import { ActionButton, ActionForm, SlipViewer } from "@/components/features/admin/controls";
import { AdminHeader, dt, flat, type SP, StatusBadge, thb } from "@/components/features/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminApi } from "@/lib/api/endpoints";
import { staffData } from "@/lib/auth";

export const metadata = { title: "เติมเงินกระเป๋า" };
const TABS = [
    { v: "pending", l: "รอตรวจ" },
    { v: "approved", l: "อนุมัติแล้ว" },
    { v: "rejected", l: "ปฏิเสธ" },
    { v: "reconcile", l: "กระทบยอด QR" },
] as const;

const REASONS: Record<string, string> = {
    amount_mismatch: "ยอดไม่ตรง", late_payment: "ชำระหลัง QR หมดอายุ", payment_time_unknown: "ยังยืนยันเวลาที่เงินเข้าไม่ได้",
    invalid_payment_time: "เวลาโอนไม่สอดคล้องกับรายการ", provider_evidence_mismatch: "ข้อมูลผู้ให้บริการไม่ตรง",
    multiple_transactions: "พบหลายธุรกรรมในเลขอ้างอิงเดียว",
};

/** ลูกค้าเติมเงินด้วยสลิป → แอดมินตรวจยอดในบัญชีแล้วอนุมัติ = ยอดเข้ากระเป๋าทันที */
export default async function AdminWallet({ searchParams }: { searchParams: SP }) {
    const sp = flat(await searchParams);
    const status = TABS.find((t) => t.v === sp.status)?.v ?? "pending";
    const q = (sp.q ?? "").trim();
    const reconcile = status === "reconcile";
    const [rows, qrRows] = await staffData(
        ["payments.manage", "wallet.manage"],
        Promise.all([reconcile ? [] : adminApi.topups(status, q), reconcile ? adminApi.qrReconciliation(q) : []]),
    );
    return (
        <>
            <AdminHeader
                title="เติมเงินกระเป๋า"
                subtitle="ตรวจยอดที่ได้รับจากสลิปหรือซองทรูมันนี่ก่อนอนุมัติ · อนุมัติแล้วยอดเข้ากระเป๋าลูกค้าทันที"
            />
            <nav aria-label="สถานะ" className="mb-4 flex gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t.v}
                        href={`?status=${t.v}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                        aria-current={t.v === status ? "page" : undefined}
                        className="rounded-full border border-border px-4 py-2 text-sm aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                    >
                        {t.l}
                    </Link>
                ))}
            </nav>
            <form className="mb-4 flex max-w-xl gap-2">
                <input type="hidden" name="status" value={status} />
                <Input name="q" aria-label="ค้นหารายการเติมเครดิต" placeholder="เลขรายการ อีเมล หรือเลขธุรกรรม" defaultValue={q} maxLength={128} />
                <Button type="submit" variant="outline">ค้นหา</Button>
            </form>
            {rows.length === 0 && qrRows.length === 0 && (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    ไม่มีรายการในสถานะนี้
                </p>
            )}
            {qrRows.length > 0 && <ul className="grid gap-4 lg:grid-cols-2">
                {qrRows.map((row) => <li key={row.id} className="space-y-3 rounded-2xl border border-border bg-card p-5 text-sm">
                    <p className="font-medium">{REASONS[row.review_reason] ?? row.review_reason}</p>
                    <p className="break-all text-muted-foreground">{row.user.email ?? "—"} · {row.id}</p>
                    <p>อ้างอิง {row.provider_charge_id} · ธุรกรรม {row.external_ref ?? "—"}</p>
                    <p>ยอดเรียกเก็บ {thb(row.amount_satang)} · ยอดผู้ให้บริการ {row.verified_amount_satang === null ? "—" : thb(row.verified_amount_satang)}</p>
                    {row.reviewed_at ? <p>{row.reviewer?.display_name ?? row.reviewer?.email} · {dt(row.reviewed_at)} · {row.review_note}</p> :
                        <ActionForm action={reviewCreditQr.bind(null, row.id)} submit="บันทึกผลกระทบยอด" fields={[{ name: "note", label: "ผลตรวจและสิ่งที่ดำเนินการ", required: true }]} />}
                </li>)}
            </ul>}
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
                            <dt className="text-muted-foreground">ค่าธรรมเนียม / เครดิตสุทธิ</dt>
                            <dd>{thb(t.fee_satang)} / {thb(t.amount_satang - t.fee_satang)}</dd>
                            <dt className="text-muted-foreground">เลขรายการ</dt><dd className="break-all">{t.id}</dd>
                            {t.trans_ref && <><dt className="text-muted-foreground">เลขธุรกรรม</dt><dd>{t.trans_ref}</dd></>}
                            {t.review_reason && <><dt className="text-muted-foreground">ผลตรวจ</dt><dd>{t.review_reason}</dd></>}
                            {t.reviewed_at && <><dt className="text-muted-foreground">ผู้ตรวจ / เวลา</dt><dd>{t.reviewer?.display_name ?? t.reviewer?.email ?? "ระบบ"} · {dt(t.reviewed_at)}</dd></>}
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
                        {t.storage_path ? (
                            <SlipViewer getUrl={slipImageUrl.bind(null, t.storage_path)} />
                        ) : (
                            <p className="text-sm text-muted-foreground">ซองทรูมันนี่</p>
                        )}
                        {t.gift_url && (
                            <a href={t.gift_url} target="_blank" rel="noopener noreferrer" className="w-fit text-sm font-medium text-primary hover:underline">
                                เปิดซองใน TrueMoney
                            </a>
                        )}
                        {t.status === "pending" && (
                            <div className="flex flex-wrap items-start gap-3 border-t border-border pt-3">
                                {t.storage_path ? <ActionForm action={approveBankCredit.bind(null, t.id)} submit="ยืนยันยอดรับจริง" fields={[
                                    { name: "trans_ref", label: "เลขธุรกรรมจากธนาคาร", required: true },
                                    { name: "receiver_account", label: "เลขบัญชีบริษัทที่รับเงิน", required: true },
                                    { name: "amount", label: "ยอดรับจริง (บาท)", type: "number", required: true },
                                    { name: "transferred_at", label: "วันและเวลาโอน (เวลาไทย)", type: "datetime-local", required: true },
                                    { name: "note", label: "เหตุผล/ผลตรวจ" },
                                ]} /> : <ActionButton
                                    action={reviewTopup.bind(null, t.id, "approve", undefined)}
                                    label="อนุมัติ"
                                    confirm={`ยืนยันเงินเข้า ${thb(t.amount_satang)}`}
                                    variant="default"
                                    done="อนุมัติแล้ว"
                                />}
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
