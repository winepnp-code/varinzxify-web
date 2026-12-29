import Link from "next/link";

import { dt, thb } from "@/components/features/admin/ui";
import TaxReview, { ResendTaxInvoice, VoidTaxInvoice } from "@/components/features/admin/tax-review";
import { Badge } from "@/components/ui/badge";
import type { taxApi } from "@/lib/api/endpoints";
import { TAX_ITEM_LABEL, TAX_STATUS } from "@/lib/tax";

type Queue = Awaited<ReturnType<typeof taxApi.queue>>;
export type TaxQueueItem = Queue["items"][number];
export type TaxItemNames = Queue["item_names"];

/**
 * การ์ดคำขอใบกำกับภาษี 1 รายการ (ข้อมูลผู้ขอ + ปุ่มตามสถานะ)
 *   ใช้ที่: Dashboard (app/admin/page.tsx — คำขอรอตรวจ) และหน้าประวัติ app/admin/tax-requests/page.tsx
 *   ปุ่มตรวจ/ส่งซ้ำ/ยกเลิกใบ: tax-review.tsx → app/actions/admin.ts → API /admin/tax/requests/:id/*
 */
export default function TaxRequestCard({ r, itemNames }: { r: TaxQueueItem; itemNames: TaxItemNames }) {
    return (
        <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/admin/customers/${r.user.id}`} className="font-medium text-primary hover:underline">
                    {r.user.display_name ?? r.user.customer_code}
                </Link>
                <Badge tone={TAX_STATUS[r.status]?.tone ?? "neutral"}>{TAX_STATUS[r.status]?.label ?? r.status}</Badge>
            </div>
            <dl className="grid grid-cols-[9rem_1fr] gap-1 text-sm">
                <dt className="text-muted-foreground">ยอดชำระ</dt>
                <dd className="text-lg font-semibold text-primary">{thb(r.amount_satang)}</dd>
                <dt className="text-muted-foreground">ผู้ขอ</dt>
                <dd>
                    {r.buyer_name} ({r.buyer_type === "company" ? "นิติบุคคล" : "บุคคลธรรมดา"})
                </dd>
                <dt className="text-muted-foreground">เลขผู้เสียภาษี</dt>
                <dd className="tabular-nums">
                    {r.buyer_tax_id ?? "ไม่ระบุ (บุคคลธรรมดา)"} · {r.branch_type === "branch" ? `สาขา ${r.branch_no}` : "สำนักงานใหญ่"}
                </dd>
                <dt className="text-muted-foreground">ที่อยู่</dt>
                <dd className="whitespace-pre-line">{r.buyer_address}</dd>
                <dt className="text-muted-foreground">ติดต่อ</dt>
                <dd className="truncate">
                    {r.email}
                    {r.phone ? ` · ${r.phone}` : ""}
                </dd>
                <dt className="text-muted-foreground">ใบเสร็จ</dt>
                <dd>{r.receipt.receipt_no}</dd>
                {r.review_reason && (
                    <>
                        <dt className="text-muted-foreground">ต้องตรวจเพราะ</dt>
                        <dd className="text-warning">{r.review_reason}</dd>
                    </>
                )}
                {r.replaces && (
                    <>
                        <dt className="text-muted-foreground">ออกแทนใบเดิม</dt>
                        <dd className="text-warning">
                            {r.replaces.invoice_no} (ชื่อเดิม: {r.replaces.buyer_name})
                        </dd>
                    </>
                )}
                <dt className="text-muted-foreground">ส่งเมื่อ</dt>
                <dd>{dt(r.created_at)}</dd>
                {r.note && (
                    <>
                        <dt className="text-muted-foreground">หมายเหตุลูกค้า</dt>
                        <dd>{r.note}</dd>
                    </>
                )}
                {r.item && (
                    <>
                        <dt className="text-muted-foreground">รายการในใบ</dt>
                        <dd>{TAX_ITEM_LABEL[r.item]}</dd>
                    </>
                )}
                {r.admin_note && (
                    <>
                        <dt className="text-muted-foreground">หมายเหตุร้าน</dt>
                        <dd>{r.admin_note}</dd>
                    </>
                )}
            </dl>
            {r.status === "pending" && (
                <TaxReview id={r.id} amountText={thb(r.amount_satang)} suggested={r.suggested_item} items={itemNames} />
            )}
            {r.invoice_id && r.status !== "voided" && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Link href={`/account/tax-invoices/${r.invoice_id}`} className="text-sm text-primary hover:underline">
                        ดูเอกสาร
                    </Link>
                    {/* PDF ต้นฉบับตัวเดียวกับที่แนบอีเมล (app/(main)/account/tax-invoices/[id]/pdf/route.ts) */}
                    <a href={`/account/tax-invoices/${r.invoice_id}/pdf`} className="text-sm text-primary hover:underline">
                        ดาวน์โหลด PDF
                    </a>
                    {/* ส่งซ้ำได้ทั้งตอนยังไม่ส่ง และส่งแล้ว (ลูกค้าขอใหม่) · API นับจำนวนครั้งที่ลองใหม่ให้ */}
                    {["approved", "emailed"].includes(r.status) && <ResendTaxInvoice id={r.id} />}
                </div>
            )}
            {r.invoice_id && ["approved", "generating", "emailed"].includes(r.status) && (
                <VoidTaxInvoice id={r.id} buyer={r.buyer_name} amountText={thb(r.amount_satang)} />
            )}
        </li>
    );
}
