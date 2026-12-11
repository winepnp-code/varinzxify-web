import type { Metadata } from "next";
import Link from "next/link";

import TaxRequestForm from "@/components/features/account/tax-request-form";
import TaxRequestList from "@/components/features/account/tax-request-list";
import { taxApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { formatTHB } from "@/lib/validators";

export const metadata: Metadata = { title: "ขอใบกำกับภาษี", robots: { index: false } };

/**
 * หน้าขอใบกำกับภาษี (บัญชีลูกค้า) — ขอได้จาก "รายการเติมเงินด้วยสลิป" ที่อนุมัติแล้ว ยอดตั้งแต่ขั้นต่ำ (1,000 บาท)
 *   ข้อมูล: API GET /tax/eligible, /tax/requests, /tax/profiles (varinzxify-api/src/modules/invoices/tax.service.ts)
 *   ฟอร์ม: components/features/account/tax-request-form.tsx · รายการคำขอ: tax-request-list.tsx
 *   เอกสาร: /account/tax-invoices/[id] (พิมพ์/บันทึกเป็น PDF)
 */
export default async function TaxInvoicesPage() {
    const actor = await requireActor("/account/tax-invoices");
    const [eligible, requests, profiles] = await Promise.all([taxApi.eligible(), taxApi.requests(), taxApi.profiles()]);
    const available = eligible.topups.filter((t) => !t.request_status);

    return (
        <div className="space-y-8">
            <header className="space-y-1">
                <p className="text-sm font-medium text-primary">Tax Invoice</p>
                <h1 className="text-3xl">ขอใบกำกับภาษี</h1>
                <p className="text-sm text-muted-foreground">
                    ขอได้จากการเติมเงินเข้ากระเป๋าครั้งละ {formatTHB(eligible.min_topup_satang)} ขึ้นไป ภายใน{" "}
                    {eligible.request_days} วันหลังเติม · เมื่อข้อมูลครบ ระบบออกเอกสารให้อัตโนมัติ ดาวน์โหลดหรือกดส่งเข้าอีเมลได้ที่หน้านี้
                </p>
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
                    ยังไม่มีรายการเติมเงินที่ขอใบกำกับภาษีได้ (ต้องเติมด้วยสลิปครั้งละ {formatTHB(eligible.min_topup_satang)} ขึ้นไป
                    และร้านอนุมัติแล้ว) ·{" "}
                    <Link href="/topup" className="text-primary hover:underline">
                        ไปเติมเงิน
                    </Link>
                </p>
            )}

            <section className="space-y-3">
                <h2 className="text-lg">คำขอของฉัน</h2>
                <TaxRequestList items={requests} profiles={profiles} vatRate={eligible.vat_rate} />
            </section>
        </div>
    );
}
