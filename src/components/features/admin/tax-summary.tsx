import { buttonVariants } from "@/components/ui/button";
import { taxApi } from "@/lib/api/endpoints";

import { ADMIN_CARD, DataTable, thb } from "./ui";

/** "2026-12" → "ธันวาคม 2569" */
export const monthLabel = (month: string) =>
    new Date(`${month}-01T00:00:00+07:00`).toLocaleDateString("th-TH", { month: "long", year: "numeric", timeZone: "Asia/Bangkok" });

/**
 * ยอดสรุปภาษีของเดือน (ไม่เลือก = เดือนนี้) แยกบริษัท/บุคคล/ใบเสร็จที่ยังไม่มีใบกำกับ ไม่นับซ้ำ — บนสุดของหน้าภาษี (app/admin/tax/page.tsx)
 *   ข้อมูล: API GET /admin/tax/summary (varinzxify-api/src/modules/invoices/tax.service.ts summary)
 */
export default async function TaxSummary({ month, tab }: { month?: string; tab: string }) {
    const sum = await taxApi.summary(month);
    const vatTotal = sum.company.vat_satang + sum.person.vat_satang + sum.abbreviated.vat_satang;
    return (
        <section aria-labelledby="tax-sum" className={`${ADMIN_CARD} mb-6 p-4`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="tax-sum" className="text-base font-semibold">
                    ยอดสรุป {monthLabel(sum.month)}
                </h2>
                <form className="flex items-center gap-2">
                    <input type="hidden" name="tab" value={tab} />
                    <input
                        type="month"
                        name="month"
                        aria-label="เดือนของวันที่ในใบ"
                        defaultValue={sum.month}
                        className="h-10 rounded-full border border-input bg-card px-4 text-sm shadow-sm"
                    />
                    <button type="submit" className={buttonVariants({ size: "sm", variant: "outline" })}>
                        เปลี่ยนเดือน
                    </button>
                </form>
            </div>
            <DataTable
                rows={[
                    { name: "ใบเต็มรูป · บริษัท", ...sum.company },
                    { name: "ใบเต็มรูป · บุคคลธรรมดา", ...sum.person },
                    // ร้านไม่ออกใบอย่างย่อ แสดงเฉพาะเดือนที่เคยมี
                    ...(sum.abbreviated.count ? [{ name: "ใบอย่างย่อ (ไม่ได้ขอเต็มรูป)", ...sum.abbreviated }] : []),
                    // ใบเสร็จธรรมดาไม่ใช่ใบกำกับ จึงไม่แยก VAT
                    { name: "ใบเสร็จธรรมดา (ยังไม่มีใบกำกับ)", ...sum.receipt, subtotal_satang: null, vat_satang: null },
                    { name: "ใบที่ยกเลิก (ไม่รวมใน VAT)", ...sum.voided },
                ]}
                columns={[
                    { label: "ประเภท", cell: (r) => r.name },
                    { label: "จำนวนใบ", cell: (r) => r.count.toLocaleString("th-TH") },
                    { label: "ก่อน VAT", cell: (r) => thb(r.subtotal_satang) },
                    { label: "VAT", cell: (r) => thb(r.vat_satang) },
                    { label: "รวม", cell: (r) => thb(r.total_satang) },
                ]}
            />
            <p className="mt-3 text-sm">
                VAT จากใบกำกับที่ใช้งานในเดือนนี้ <strong>{thb(vatTotal)}</strong>{" "}
                <span className="text-muted-foreground">
                    · ยังไม่รวม VAT ของยอดใบเสร็จธรรมดา ให้ผู้ทำบัญชีตรวจก่อนยื่นภาษี
                </span>
            </p>
        </section>
    );
}
