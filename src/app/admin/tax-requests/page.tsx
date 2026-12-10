import Link from "next/link";

import { AdminHeader, dt, flat, type SP, thb } from "@/components/features/admin/ui";
import TaxReview, { ResendTaxInvoice, VoidTaxInvoice } from "@/components/features/admin/tax-review";
import { Badge } from "@/components/ui/badge";
import { taxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { TAX_ITEM_LABEL, TAX_STATUS } from "@/lib/tax";

export const metadata = { title: "คำขอใบกำกับภาษี" };
const TABS = ["pending", "needs_changes", "approved", "emailed", "voided", "rejected", "cancelled"] as const;

/**
 * คิวคำขอใบกำกับภาษี (สิทธิ์ payments.manage) — ลูกค้าขอจากยอดเติมเงินด้วยสลิป ≥ 1,000 บาท
 *   ข้อมูล: API GET /admin/tax/requests?status= (varinzxify-api/src/modules/invoices/tax.service.ts)
 *   ปุ่มตรวจ: components/features/admin/tax-review.tsx · เปลี่ยนยอดขั้นต่ำ/ข้อมูลผู้ขาย: /admin/settings/tax
 */
export default async function AdminTaxRequests({ searchParams }: { searchParams: SP }) {
    await requireStaff("payments.manage");
    const sp = flat(await searchParams);
    const status = TABS.find((t) => t === sp.status) ?? "pending";
    const { items, item_names } = await taxApi.queue(status);
    return (
        <>
            <AdminHeader
                title="คำขอใบกำกับภาษี"
                subtitle="ลูกค้าขอจากยอดเติมเงิน ≥ 1,000 บาท · ตรวจชื่อ เลขผู้เสียภาษี และที่อยู่ก่อนอนุมัติ — อนุมัติแล้วออกเลขที่จริงทันที"
            />
            <nav aria-label="สถานะ" className="mb-4 flex flex-wrap gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t}
                        href={`?status=${t}`}
                        aria-current={t === status ? "page" : undefined}
                        className="rounded-full border border-border px-4 py-2 text-sm aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                    >
                        {TAX_STATUS[t]!.label}
                    </Link>
                ))}
                <Link href="/admin/settings/tax" className="ms-auto self-center text-sm text-primary hover:underline">
                    ตั้งค่าภาษี / ยอดขั้นต่ำ →
                </Link>
            </nav>
            {items.length === 0 && (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    ไม่มีรายการในสถานะนี้
                </p>
            )}
            <ul className="grid gap-4 lg:grid-cols-2">
                {items.map((r) => (
                    <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                                href={`/admin/customers/${r.user.id}`}
                                className="font-medium text-primary hover:underline"
                            >
                                {r.user.display_name ?? r.user.customer_code}
                            </Link>
                            <Badge tone={TAX_STATUS[r.status]?.tone ?? "neutral"}>
                                {TAX_STATUS[r.status]?.label ?? r.status}
                            </Badge>
                        </div>
                        <dl className="grid grid-cols-[9rem_1fr] gap-1 text-sm">
                            <dt className="text-muted-foreground">ยอดเติมเงิน</dt>
                            <dd className="text-lg font-semibold text-primary">{thb(r.amount_satang)}</dd>
                            <dt className="text-muted-foreground">ผู้ขอ</dt>
                            <dd>
                                {r.buyer_name} ({r.buyer_type === "company" ? "นิติบุคคล" : "บุคคลธรรมดา"})
                            </dd>
                            <dt className="text-muted-foreground">เลขผู้เสียภาษี</dt>
                            <dd className="tabular-nums">
                                {r.buyer_tax_id} · {r.branch_type === "branch" ? `สาขา ${r.branch_no}` : "สำนักงานใหญ่"}
                            </dd>
                            <dt className="text-muted-foreground">ที่อยู่</dt>
                            <dd className="whitespace-pre-line">{r.buyer_address}</dd>
                            <dt className="text-muted-foreground">ติดต่อ</dt>
                            <dd className="truncate">
                                {r.email}
                                {r.phone ? ` · ${r.phone}` : ""}
                            </dd>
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
                            <TaxReview
                                id={r.id}
                                amountText={thb(r.amount_satang)}
                                suggested={r.suggested_item}
                                items={item_names}
                            />
                        )}
                        {r.invoice_id && r.status !== "voided" && (
                            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                                <Link
                                    href={`/account/tax-invoices/${r.invoice_id}`}
                                    className="text-sm text-primary hover:underline"
                                >
                                    ดูเอกสาร
                                </Link>
                                {r.status === "approved" && <ResendTaxInvoice id={r.id} />}
                            </div>
                        )}
                        {r.invoice_id && ["approved", "generating", "emailed"].includes(r.status) && (
                            <VoidTaxInvoice id={r.id} buyer={r.buyer_name} amountText={thb(r.amount_satang)} />
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}
