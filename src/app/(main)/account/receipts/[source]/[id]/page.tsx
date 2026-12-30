import { FileDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Detail, documentDate, DocumentLogo, money, SellerDetails, VerifyQr } from "@/components/features/account/document-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { bahtText } from "@/lib/tax";
import { paysWholesale } from "@/lib/validators/access";

export const metadata: Metadata = { title: "ใบเสร็จ", robots: { index: false } };

const CARD = "space-y-2 rounded-2xl border border-border bg-card p-5";

/**
 * หน้าใบเสร็จ 1 ใบ (อ่านง่ายบนมือถือ: ผู้ขาย · ลูกค้า · รายการ · สรุป) + ปุ่มดาวน์โหลด PDF
 *   ข้อมูล: API GET /receipts/:source/:id (เจ้าของเท่านั้น) ← modules/invoices/receipt.service.ts
 *   เข้าจาก: /account/receipts (components/features/account/receipt-list.tsx)
 */
export default async function ReceiptPage({ params }: { params: Promise<{ source: string; id: string }> }) {
    const { source, id } = await params;
    const actor = await requireActor(`/account/receipts/${source}/${id}`);
    let r: Awaited<ReturnType<typeof accountApi.receipt>>;
    try {
        r = await accountApi.receipt(source, id);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }
    const { store } = await getSettings();
    const abbreviated = r.kind === "abbreviated";
    const title = abbreviated ? "ใบเสร็จรับเงิน/ใบกำกับภาษีอย่างย่อ" : "ใบเสร็จรับเงิน";

    return (
        <div className="mx-auto max-w-xl space-y-4">
            <Link href="/account/receipts" className="text-sm text-primary hover:underline">
                กลับรายการใบเสร็จ
            </Link>
            <header className={CARD}>
                <div className="flex items-start gap-3">
                    <DocumentLogo store={store} />
                    <div className="min-w-0 flex-1">
                        <h1 className="text-xl">{title}</h1>
                        <p className="text-sm text-muted-foreground">
                            {r.receipt_no} · {documentDate(r.issued_at)}
                        </p>
                    </div>
                    <Badge tone={r.replaced_by ? "neutral" : "mint"}>{r.replaced_by ? "ยกเลิก" : "ใช้งาน"}</Badge>
                </div>
                {r.replaced_by ? (
                    <p className="text-sm text-muted-foreground">
                        ออกใบกำกับภาษีเต็มรูปแทนแล้ว{" "}
                        <Link href={`/account/tax-invoices/${r.replaced_by.id}`} className="text-primary hover:underline">
                            เลขที่ {r.replaced_by.invoice_no}
                        </Link>
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm">
                            <a href={`/account/receipts/${r.source}/${encodeURIComponent(r.source_id)}/pdf`}>
                                <FileDown aria-hidden="true" />
                                ดาวน์โหลด PDF
                            </a>
                        </Button>
                        {/* ขอเองได้เฉพาะตัวแทนจำหน่าย */}
                        {paysWholesale(actor) && (
                            <Button asChild size="sm" variant="soft">
                                <Link href="/account/tax-invoices">ขอใบกำกับภาษีเต็มรูป</Link>
                            </Button>
                        )}
                    </div>
                )}
            </header>

            <section className={CARD}>
                <h2 className="text-sm text-muted-foreground">ผู้ขาย</h2>
                <p className="font-medium">{r.seller.seller_name}</p>
                <SellerDetails seller={r.seller} />
            </section>

            <section className={CARD}>
                <h2 className="text-sm text-muted-foreground">ลูกค้า</h2>
                <p className="font-medium">{r.buyer_name || "ลูกค้าทั่วไป"}</p>
                <dl className="text-sm">
                    <Detail label="อีเมล">{r.email}</Detail>
                </dl>
            </section>

            <section className={CARD}>
                <h2 className="text-sm text-muted-foreground">รายการ</h2>
                <ul className="divide-y divide-border">
                    {r.lines.map((l, i) => (
                        <li key={i} className="flex items-baseline justify-between gap-4 py-2">
                            <span>
                                {i + 1}. {l.name}
                                {l.quantity > 1 && <span className="text-muted-foreground"> × {l.quantity}</span>}
                            </span>
                            <span className="shrink-0 tabular-nums">{money(l.amount_satang)}</span>
                        </li>
                    ))}
                </ul>
            </section>

            <section className={CARD}>
                <h2 className="text-sm text-muted-foreground">สรุป</h2>
                <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm tabular-nums">
                    {abbreviated && r.vat_satang != null && (
                        <>
                            <dt>มูลค่าก่อนภาษี</dt>
                            <dd className="text-end">{money(r.amount_satang - r.vat_satang)}</dd>
                            <dt>ภาษีมูลค่าเพิ่ม {r.vat_rate}%</dt>
                            <dd className="text-end">{money(r.vat_satang)}</dd>
                        </>
                    )}
                    <dt className="pt-2 text-base font-medium">รวมเป็นเงิน</dt>
                    <dd className="pt-2 text-end text-lg font-semibold text-primary">{money(r.amount_satang)} บาท</dd>
                </dl>
                <p className="text-end text-sm text-muted-foreground">({bahtText(r.amount_satang)})</p>
                <p className="text-xs text-muted-foreground">
                    {abbreviated ? "ราคารวมภาษีมูลค่าเพิ่มแล้ว" : "เอกสารนี้ไม่ใช่ใบกำกับภาษี"}
                </p>
            </section>

            <section className={CARD}>
                <VerifyQr verify={r.verify} />
            </section>
        </div>
    );
}
