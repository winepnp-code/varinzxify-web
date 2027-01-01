import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import TaxRequestForm from "@/components/features/account/tax-request-form";
import TaxRequestList from "@/components/features/account/tax-request-list";
import { taxApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { formatTHB } from "@/lib/validators/money";
import { paysWholesale } from "@/lib/validators/access";

export const metadata: Metadata = { title: "ขอใบกำกับภาษี", robots: { index: false } };

/**
 * หน้าขอใบกำกับภาษี (เฉพาะบัญชีตัวแทนจำหน่าย) — ขอได้จากใบเสร็จทุกใบ (เติมเงิน/จ่ายตรง) · บริษัทที่ชื่อผู้โอนตรงออกทันที นอกนั้นทีมงานตรวจก่อน
 *   ข้อมูล: API GET /tax/eligible, /tax/requests, /tax/profiles (varinzxify-api/src/modules/invoices/tax.service.ts)
 *   ฟอร์ม: components/features/account/tax-request-form.tsx · รายการคำขอ: tax-request-list.tsx
 *   เอกสาร: /account/tax-invoices/[id] (พิมพ์/บันทึกเป็น PDF)
 */
export default async function TaxInvoicesPage() {
    const actor = await requireActor("/account/tax-invoices");
    // ลูกค้าปลีกไม่มีหน้านี้ (ใบที่ร้านออกให้ เปิดจากหน้าใบเสร็จ)
    if (!paysWholesale(actor)) redirect("/account/receipts");
    const [eligible, requests, profiles] = await Promise.all([taxApi.eligible(), taxApi.requests(), taxApi.profiles()]);
    const available = eligible.topups.filter((t) => !t.request_status);

    return (
        <div className="space-y-8">
            <header className="space-y-1">
                <p className="text-sm font-medium text-primary">Tax Invoice</p>
                <h1 className="text-3xl">ขอใบกำกับภาษี</h1>
                <ul className="list-disc space-y-1 ps-5 text-sm text-muted-foreground">
                    <li>
                        {eligible.same_month_only
                            ? "ขอได้ภายในเดือนที่จ่ายเงินเท่านั้น พ้นเดือนแล้วขอย้อนหลังผ่านเว็บไม่ได้"
                            : `ขอได้ภายใน ${eligible.request_days} วันหลังชำระเงิน`}
                    </li>
                    <li>
                        บริษัท: ยอดตั้งแต่ {formatTHB(eligible.min_topup_satang)} และชื่อผู้โอนบนสลิปตรงกับชื่อบริษัท ออกให้ทันที
                    </li>
                    <li>กรณีอื่น เช่น จ่ายผ่าน QR ยอดต่ำกว่านั้น หรือบุคคลธรรมดา ทีมงานตรวจก่อนออกให้</li>
                    <li>ได้ใบแล้วกรุณาดาวน์โหลดไฟล์เก็บไว้เอง</li>
                </ul>
            </header>

            {!eligible.enabled ? (
                <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                    ร้านยังไม่เปิดให้ขอใบกำกับภาษีออนไลน์ กรุณา{" "}
                    <Link href="/contact" className="text-primary hover:underline">
                        ติดต่อร้าน
                    </Link>
                </p>
            ) : available.length ? (
                <section className="rounded-2xl border border-border bg-card p-5">
                    <h2 className="mb-4 text-lg">ส่งคำขอใหม่</h2>
                    <TaxRequestForm
                        topups={available}
                        profiles={profiles}
                        defaultEmail={actor.email ?? ""}
                        vatRate={eligible.vat_rate}
                    />
                </section>
            ) : (
                <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                    {eligible.same_month_only
                        ? "ไม่มีรายการชำระเงินเดือนนี้ที่ขอใบกำกับภาษีได้ รายการเดือนก่อนกรุณาติดต่อร้าน"
                        : `ยังไม่มีรายการชำระเงินที่ขอใบกำกับภาษีได้ใน ${eligible.request_days} วันที่ผ่านมา`}
                </p>
            )}

            <section className="space-y-3">
                <h2 className="text-lg">คำขอของฉัน</h2>
                <TaxRequestList items={requests} profiles={profiles} vatRate={eligible.vat_rate} />
            </section>
        </div>
    );
}
