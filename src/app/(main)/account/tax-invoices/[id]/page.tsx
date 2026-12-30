import { FileDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Detail, documentDate, DocumentLogo, money, SellerDetails, VerifyQr } from "@/components/features/account/document-parts";
import { PrintButton } from "@/components/features/account/print-button";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { taxApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { paysWholesale } from "@/lib/validators/access";
import { getSettings } from "@/lib/data";
import { bahtText } from "@/lib/tax";

export const metadata: Metadata = { title: "ใบกำกับภาษี", robots: { index: false } };

/**
 * เอกสารใบเสร็จรับเงิน/ใบกำกับภาษี (ฉบับที่ออกแล้ว) — แสดงบนเว็บ + ดาวน์โหลด PDF ต้นฉบับ + พิมพ์ (A4)
 *   ข้อมูล: API GET /tax/invoices/:id (เจ้าของหรือทีมการเงินเท่านั้น คนอื่นได้ 404)
 *   PDF ต้นฉบับ: ไฟล์เดียวกับที่แนบอีเมล สร้างฝั่ง API (modules/invoices/tax-pdf.ts) ← ลิงก์ ./pdf/route.ts
 *   ตอนพิมพ์ซ่อนทุกอย่างยกเว้น #tax-doc (CSS ด้านล่าง)
 */
export default async function TaxInvoiceDocument({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const actor = await requireActor(`/account/tax-invoices/${id}`);
    let inv: Awaited<ReturnType<typeof taxApi.invoice>>;
    try {
        inv = await taxApi.invoice(id);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }
    const { store } = await getSettings();

    return (
        <div className="space-y-4">
            <style>{`@media print {
                body * { visibility: hidden !important; }
                #tax-doc, #tax-doc * { visibility: visible !important; }
                #tax-doc { position: absolute; inset: 0 auto auto 0; width: 100%; border: 0; box-shadow: none; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
                @page { size: A4; margin: 12mm; }
            }`}</style>
            <div className="flex flex-wrap items-center gap-3">
                <Link
                    href={paysWholesale(actor) ? "/account/tax-invoices" : "/account/receipts"}
                    className="text-sm text-primary hover:underline"
                >
                    {paysWholesale(actor) ? "กลับรายการคำขอ" : "กลับรายการใบเสร็จ"}
                </Link>
                <span className="ms-auto flex flex-wrap gap-2">
                    {/* ไฟล์ PDF ต้นฉบับจากระบบ (ตัวเดียวกับที่แนบอีเมล) */}
                    <Button asChild>
                        <a href={`/account/tax-invoices/${encodeURIComponent(id)}/pdf`}>
                            <FileDown aria-hidden="true" />
                            ดาวน์โหลด PDF ต้นฉบับ
                        </a>
                    </Button>
                    <PrintButton label="พิมพ์" variant="soft" />
                </span>
            </div>

            <article
                id="tax-doc"
                className="mx-auto max-w-[210mm] space-y-6 rounded-2xl border border-border bg-card p-5 text-sm text-card-foreground sm:p-8"
            >
                <header className="flex flex-wrap items-start justify-between gap-5">
                    <div className="flex items-center gap-3">
                        <DocumentLogo store={store} />
                        <p className="font-display text-xl font-semibold text-primary">{store.name}</p>
                    </div>
                    <div className="space-y-0.5 sm:text-end">
                        <h1 className="text-xl font-semibold text-primary">ใบเสร็จรับเงิน/ใบกำกับภาษี</h1>
                        <p className="text-xs text-muted-foreground">RECEIPT / TAX INVOICE · ต้นฉบับ / ORIGINAL</p>
                        <p className="pt-1 font-semibold">เลขที่ {inv.invoice_no}</p>
                        <p>วันที่ {documentDate(inv.issued_at)}</p>
                    </div>
                </header>

                <div className="grid gap-3 sm:grid-cols-2 print:grid-cols-2">
                    <section className="space-y-2 rounded-xl bg-primary/5 p-4">
                        <h2 className="text-xs font-semibold text-primary">ผู้ขาย</h2>
                        <p className="font-semibold">{inv.seller.seller_name}</p>
                        <SellerDetails seller={inv.seller} />
                    </section>
                    <section className="space-y-2 rounded-xl bg-primary/5 p-4">
                        <h2 className="text-xs font-semibold text-primary">ลูกค้า</h2>
                        <p className="font-semibold">{inv.buyer_name}</p>
                        <dl className="space-y-2">
                            <Detail label="ที่อยู่">{inv.buyer_address}</Detail>
                            <Detail label="เลขประจำตัวผู้เสียภาษี">
                                {inv.buyer_tax_id &&
                                    `${inv.buyer_tax_id}${inv.buyer_type === "person" ? "" : ` (${inv.buyer_branch})`}`}
                            </Detail>
                            <Detail label="โทร">{inv.buyer_phone}</Detail>
                        </dl>
                    </section>
                </div>

                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-primary text-primary-foreground">
                            <th className="rounded-s-lg p-2 text-start font-medium">รายการ</th>
                            <th className="p-2 text-end font-medium">จำนวน</th>
                            <th className="hidden p-2 text-end font-medium sm:table-cell print:table-cell">ราคา/หน่วย</th>
                            <th className="rounded-e-lg p-2 text-end font-medium">จำนวนเงิน</th>
                        </tr>
                    </thead>
                    <tbody>
                        {inv.lines.map((l, i) => (
                            <tr key={i} className="border-b border-border">
                                <td className="p-2">
                                    {i + 1}. {l.name}
                                </td>
                                <td className="p-2 text-end tabular-nums">{l.quantity}</td>
                                <td className="hidden p-2 text-end tabular-nums sm:table-cell print:table-cell">
                                    {money(l.unit_price_satang)}
                                </td>
                                <td className="p-2 text-end tabular-nums">{money(l.unit_price_satang * l.quantity)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="space-y-3">
                    <dl className="ms-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1 px-2 tabular-nums">
                        <dt className="text-end text-muted-foreground">มูลค่าก่อนภาษี</dt>
                        <dd className="text-end">{money(inv.subtotal_satang)}</dd>
                        <dt className="text-end text-muted-foreground">ภาษีมูลค่าเพิ่ม {inv.vat_rate}%</dt>
                        <dd className="text-end">{money(inv.vat_satang)}</dd>
                    </dl>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/5 px-4 py-3">
                        <span className="text-muted-foreground">({bahtText(inv.total_satang)})</span>
                        <span className="ms-auto flex items-baseline gap-3">
                            <span className="font-medium">รวมเป็นเงิน</span>
                            <span className="text-lg font-semibold text-primary tabular-nums">
                                {money(inv.total_satang)} บาท
                            </span>
                        </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        ราคาในตารางรวมภาษีมูลค่าเพิ่มแล้ว
                        {inv.reference && (
                            <>
                                <br />
                                {inv.reference}
                            </>
                        )}
                    </p>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-6 border-t border-border pt-5">
                    <VerifyQr verify={inv.verify} />
                    <div className="flex gap-6 text-center text-xs text-muted-foreground">
                        {["ผู้รับสินค้า / บริการ", "ผู้มีอำนาจลงนาม"].map((label) => (
                            <p key={label} className="w-32 border-t border-dashed border-muted-foreground pt-1">
                                {label}
                            </p>
                        ))}
                    </div>
                </div>
            </article>
        </div>
    );
}
