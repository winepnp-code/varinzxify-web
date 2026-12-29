import { FileDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PrintButton } from "@/components/features/account/print-button";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { taxApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { paysWholesale } from "@/lib/validators/access";
import { getSettings } from "@/lib/data";
import { bahtText } from "@/lib/tax";

export const metadata: Metadata = { title: "ใบกำกับภาษี", robots: { index: false } };

const money = (satang: number) =>
    (satang / 100).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
    const settings = await getSettings();
    const date = new Date(inv.issued_at).toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Bangkok",
    });

    return (
        <div className="space-y-4">
            <style>{`@media print {
                body * { visibility: hidden !important; }
                #tax-doc, #tax-doc * { visibility: visible !important; }
                #tax-doc { position: absolute; inset: 0 auto auto 0; width: 100%; border: 0; box-shadow: none; }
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
                className="mx-auto max-w-[210mm] space-y-6 rounded-2xl border border-border bg-card p-8 text-sm text-card-foreground"
            >
                <header className="flex flex-wrap justify-between gap-6 border-b border-primary/30 pb-5">
                    <div className="space-y-1">
                        <p className="font-display text-2xl font-semibold text-primary">{settings.store.name}</p>
                        <p className="font-medium">{inv.seller.seller_name}</p>
                        <p>{inv.seller.seller_branch || "สำนักงานใหญ่"}</p>
                        <p className="max-w-xs whitespace-pre-line">{inv.seller.seller_address}</p>
                        <p>เลขประจำตัวผู้เสียภาษี : {inv.seller.seller_tax_id}</p>
                    </div>
                    <div className="space-y-1 text-end">
                        <p className="text-lg text-primary">ใบเสร็จรับเงิน/ใบกำกับภาษี</p>
                        <p className="text-muted-foreground">RECEIPT / TAX INVOICE</p>
                        <p className="text-muted-foreground">ต้นฉบับ / ORIGINAL</p>
                        <p>
                            เลขที่ : <strong>{inv.invoice_no}</strong>
                        </p>
                        <p>วันที่ : {date}</p>
                    </div>
                </header>

                <section className="space-y-1">
                    <h2 className="text-base font-semibold">ข้อมูลลูกค้า / Customer Information</h2>
                    <p>ชื่อผู้ซื้อ : {inv.buyer_name}</p>
                    <p>ที่อยู่ : {inv.buyer_address}</p>
                    {inv.buyer_tax_id && (
                        <p>
                            เลขประจำตัวผู้เสียภาษี : {inv.buyer_tax_id}
                            {inv.buyer_type !== "person" && ` (${inv.buyer_branch})`}
                        </p>
                    )}
                    {inv.buyer_phone && <p>โทร. {inv.buyer_phone}</p>}
                </section>

                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-pastel-pink text-start">
                            <th className="w-14 rounded-s-lg p-2 text-start font-medium">ลำดับ</th>
                            <th className="p-2 text-start font-medium">รายละเอียด</th>
                            <th className="p-2 text-end font-medium">จำนวน</th>
                            <th className="p-2 text-end font-medium">ราคา</th>
                            <th className="rounded-e-lg p-2 text-end font-medium">มูลค่า</th>
                        </tr>
                    </thead>
                    <tbody>
                        {inv.lines.map((l, i) => (
                            <tr key={i} className="border-b border-border">
                                <td className="p-2">{i + 1}</td>
                                <td className="p-2">{l.name}</td>
                                <td className="p-2 text-end tabular-nums">{l.quantity}</td>
                                <td className="p-2 text-end tabular-nums">{money(l.unit_price_satang)}</td>
                                <td className="p-2 text-end tabular-nums">{money(l.unit_price_satang * l.quantity)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <dl className="ms-auto grid max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1 tabular-nums">
                    <dt className="text-end">รวมเป็นเงิน</dt>
                    <dd className="text-end">{money(inv.total_satang)}</dd>
                    <dt className="text-end">ส่วนลด</dt>
                    <dd className="text-end">0.00</dd>
                    <dt className="text-end">มูลค่าก่อนภาษี</dt>
                    <dd className="text-end">{money(inv.subtotal_satang)}</dd>
                    <dt className="text-end">ภาษีมูลค่าเพิ่ม {inv.vat_rate}%</dt>
                    <dd className="text-end">{money(inv.vat_satang)}</dd>
                </dl>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-pastel-pink px-4 py-3">
                    <span className="font-medium">จำนวนเงินรวมทั้งสิ้น</span>
                    <span className="text-lg font-semibold text-primary tabular-nums">
                        {money(inv.total_satang)} บาท
                    </span>
                </div>
                <p>({bahtText(inv.total_satang)})</p>
                {inv.reference && <p className="text-xs text-muted-foreground">{inv.reference}</p>}

                <div className="grid grid-cols-2 gap-8 pt-10 text-center text-muted-foreground">
                    <p>
                        ........................................
                        <br />
                        ผู้รับสินค้า / บริการ
                    </p>
                    <p>
                        ........................................
                        <br />
                        ผู้มีอำนาจลงนาม
                    </p>
                </div>
                <footer className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
                    {inv.seller.seller_name} · Digital Products &amp; Services
                </footer>
            </article>
        </div>
    );
}
