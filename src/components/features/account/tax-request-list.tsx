"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { cancelTaxRequest, emailTaxInvoice } from "@/app/actions/account";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { hasDocument, TAX_STATUS } from "@/lib/tax";
import { formatTHB } from "@/lib/validators";

import TaxRequestForm, { type TaxProfile } from "./tax-request-form";

export type TaxRequestView = {
    id: string;
    receipt: { source_id: string; receipt_no: string };
    amount_satang: number;
    status: string;
    admin_note: string | null;
    invoice_id: string | null;
    invoice_no: string | null;
    created_at: string;
    updated_at: string;
    note: string | null;
} & Omit<TaxProfile, "id">;

/**
 * รายการคำขอใบกำกับภาษีของฉัน: ติดตามสถานะ · แก้ไขเมื่อร้านขอ · ยกเลิกก่อนอนุมัติ · ดาวน์โหลดเอกสาร
 * ข้อมูลจาก API GET /tax/requests (หน้า app/(main)/account/tax-invoices/page.tsx ดึงให้)
 */
export default function TaxRequestList({
    items,
    profiles,
    vatRate,
}: {
    items: TaxRequestView[];
    profiles: TaxProfile[];
    vatRate: number;
}) {
    const router = useRouter();
    const [editing, setEditing] = useState<TaxRequestView | null>(null);
    const [sending, setSending] = useState<string | null>(null);

    async function cancel(r: TaxRequestView) {
        if (
            !(await confirm({
                title: "ยกเลิกคำขอใบกำกับภาษีนี้?",
                description: "ขอใหม่จากรายการเดิมได้ภายหลัง",
                danger: true,
            }))
        )
            return;
        const res = await cancelTaxRequest(r.id);
        toast.result(res, "ยกเลิกคำขอแล้ว");
        if (res.ok) router.refresh();
    }

    async function sendEmail(invoiceId: string) {
        setSending(invoiceId);
        const result = await emailTaxInvoice(invoiceId);
        setSending(null);
        toast.result(result, "ส่งใบกำกับภาษีไปยังอีเมลแล้ว");
        if (result.ok) router.refresh();
    }

    if (!items.length) return <p className="text-sm text-muted-foreground">ยังไม่มีคำขอใบกำกับภาษี</p>;

    return (
        <>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
                {items.map((r) => {
                    const st = TAX_STATUS[r.status] ?? { label: r.status, tone: "neutral" as const, hint: "" };
                    return (
                        <li key={r.id} className="flex flex-wrap items-start gap-3 p-4">
                            <div className="min-w-0 flex-1 space-y-1">
                                <p className="flex flex-wrap items-center gap-2 font-medium">
                                    <span className="tabular-nums">{formatTHB(r.amount_satang)}</span>
                                    <Badge tone={st.tone}>{st.label}</Badge>
                                    {r.invoice_no && (
                                        <span className="text-sm text-muted-foreground">เลขที่ {r.invoice_no}</span>
                                    )}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {r.buyer_name} · ใบเสร็จ {r.receipt.receipt_no} · ส่งเมื่อ{" "}
                                    {new Date(r.created_at).toLocaleString("th-TH", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                        timeZone: "Asia/Bangkok",
                                    })}
                                </p>
                                <p className="text-xs text-muted-foreground">{st.hint}</p>
                                {r.admin_note && (
                                    <p className="rounded-lg bg-pastel-peach px-3 py-2 text-sm text-warning">
                                        หมายเหตุจากร้าน: {r.admin_note}
                                    </p>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {hasDocument(r.status) && r.invoice_id && (
                                    <>
                                        <Button asChild size="sm">
                                            <Link href={`/account/tax-invoices/${r.invoice_id}`}>ดู / ดาวน์โหลด PDF</Link>
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="soft"
                                            loading={sending === r.invoice_id}
                                            disabled={sending !== null}
                                            onClick={() => sendEmail(r.invoice_id!)}
                                        >
                                            ส่งเข้าอีเมล
                                        </Button>
                                    </>
                                )}
                                {r.status === "needs_changes" && (
                                    <Button size="sm" variant="soft" onClick={() => setEditing(r)}>
                                        แก้ไขข้อมูล
                                    </Button>
                                )}
                                {(r.status === "pending" || r.status === "needs_changes") && (
                                    <Button size="sm" variant="ghost" onClick={() => cancel(r)}>
                                        ยกเลิก
                                    </Button>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>
            {/* แก้ข้อมูลตามที่ร้านขอ → ส่งกลับไปรอตรวจสอบ (Modal ของชุด UI) */}
            <Modal open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title="แก้ไขข้อมูลใบกำกับภาษี" size="lg">
                {editing && (
                    <TaxRequestForm
                        topups={[]}
                        profiles={profiles}
                        defaultEmail={editing.email}
                        vatRate={vatRate}
                        editing={{
                            id: editing.id,
                            topup: {
                                id: editing.receipt.source_id,
                                amount_satang: editing.amount_satang,
                                created_at: editing.created_at,
                            },
                            values: {
                                buyer_type: editing.buyer_type,
                                buyer_name: editing.buyer_name,
                                buyer_tax_id: editing.buyer_tax_id ?? "",
                                branch_type: editing.branch_type,
                                branch_no: editing.branch_no ?? "",
                                buyer_address: editing.buyer_address,
                                email: editing.email,
                                phone: editing.phone ?? "",
                                note: editing.note,
                            },
                        }}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
        </>
    );
}
