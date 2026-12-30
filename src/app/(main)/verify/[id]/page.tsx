import { BadgeCheck, CircleX } from "lucide-react";
import type { Metadata } from "next";

import { documentDate, DocumentLogo, money } from "@/components/features/account/document-parts";
import { ApiError } from "@/lib/api/client";
import { verifyApi } from "@/lib/api/endpoints";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "ตรวจสอบเอกสาร", robots: { index: false } };

const STATUS = {
    active: { ok: true, title: "เอกสารนี้ออกโดยร้านจริง", note: "ตรวจเลขที่ วันที่ และยอดเงินให้ตรงกับเอกสารในมือคุณ" },
    replaced: { ok: false, title: "ใบนี้ถูกแทนด้วยเอกสารใบใหม่แล้ว", note: "ใช้ใบใหม่ที่ร้านออกให้แทนใบนี้" },
    voided: { ok: false, title: "ใบนี้ถูกยกเลิกแล้ว", note: "ใช้อ้างอิงไม่ได้ มีข้อสงสัยติดต่อร้าน" },
} as const;

/**
 * หน้าตรวจสอบเอกสารจาก QR บนใบเสร็จ/ใบกำกับภาษี (เปิดได้โดยไม่ต้องเข้าระบบ)
 *   ข้อมูล: API GET /documents/:id (modules/invoices/document-verify.service.ts) ไม่มีข้อมูลส่วนตัวลูกค้า
 */
export default async function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [{ store }, doc] = await Promise.all([
        getSettings(),
        verifyApi(id).catch((err) => {
            if (err instanceof ApiError && err.status === 404) return null;
            throw err;
        }),
    ]);
    const status = doc
        ? STATUS[doc.status]
        : { ok: false, title: "ไม่พบเอกสารนี้", note: "เอกสารนี้ไม่ได้ออกจากระบบของร้าน หรือลิงก์ไม่ครบ" };
    const Icon = status.ok ? BadgeCheck : CircleX;
    return (
        <div className="container-page flex justify-center pb-16 pt-8 sm:pt-12">
            <article className="w-full max-w-md space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center gap-3">
                    <DocumentLogo store={store} />
                    <p className="font-display text-lg text-primary">{store.name}</p>
                </div>
                <div className="flex items-start gap-3">
                    <Icon
                        aria-hidden="true"
                        className={`size-8 shrink-0 ${status.ok ? "text-success" : "text-destructive"}`}
                    />
                    <div>
                        <h1 className="text-xl">{status.title}</h1>
                        <p className="text-sm text-muted-foreground">{status.note}</p>
                    </div>
                </div>
                {doc && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-border pt-4 text-sm">
                        <dt className="text-muted-foreground">เอกสาร</dt>
                        <dd className="text-end">{doc.title}</dd>
                        <dt className="text-muted-foreground">เลขที่</dt>
                        <dd className="text-end font-medium">{doc.no}</dd>
                        <dt className="text-muted-foreground">วันที่</dt>
                        <dd className="text-end">{documentDate(doc.issued_at)}</dd>
                        <dt className="text-muted-foreground">ยอดเงิน</dt>
                        <dd className="text-end text-lg font-semibold text-primary tabular-nums">
                            {money(doc.amount_satang)} บาท
                        </dd>
                    </dl>
                )}
            </article>
        </div>
    );
}
