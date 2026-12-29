import Link from "next/link";

import TaxRequestCard from "@/components/features/admin/tax-request-card";
import { TaxLateRequest } from "@/components/features/admin/tax-late-request";
import { AdminHeader, flat, SearchBar, Select, type SP } from "@/components/features/admin/ui";
import { taxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { TAX_STATUS } from "@/lib/tax";

export const metadata = { title: "คำขอใบกำกับภาษี" };
const TABS = ["pending", "needs_changes", "approved", "emailed", "voided", "rejected", "cancelled"] as const;

/**
 * คำขอใบกำกับภาษีทุกสถานะ (สิทธิ์ payments.manage) — คำขอที่รอตรวจ = ที่ระบบออกให้เองไม่ได้ (การ์ดบอกเหตุผล)
 *   ค้นด้วยชื่อหรือเลขผู้เสียภาษี (?q=) · ใบที่ออกแล้วทั้งหมด: /admin/tax-invoices
 *   คำขอรอตรวจแสดงและกดตรวจได้ที่ Dashboard (app/admin/page.tsx) · หน้านี้ = ดูทั้งหมด/ประวัติ
 *   ข้อมูล: API GET /admin/tax/requests?status= (varinzxify-api/src/modules/invoices/tax.service.ts)
 *   การ์ด: components/features/admin/tax-request-card.tsx · ปุ่มตรวจ: tax-review.tsx · เปลี่ยนยอดขั้นต่ำ/ข้อมูลผู้ขาย: /admin/settings/tax
 */
export default async function AdminTaxRequests({ searchParams }: { searchParams: SP }) {
    await requireStaff("payments.manage");
    const sp = flat(await searchParams);
    const status = TABS.find((t) => t === sp.status) ?? "pending";
    const { items, item_names } = await taxApi.queue(status, sp.q, sp.type);
    return (
        <>
            <AdminHeader
                title="คำขอใบกำกับภาษี"
                subtitle="บริษัทที่ชื่อผู้โอนตรงและยอดถึงขั้นต่ำ ระบบออกให้เอง นอกนั้นตรวจที่นี่ · ปฏิเสธได้เมื่อข้อมูลผิดหรือไม่ใช่ผู้ซื้อจริง ปฏิเสธเพราะยอดน้อยหรือเป็นบุคคลธรรมดาไม่ได้ (ประมวลรัษฎากร ม.86) · อนุมัติแล้วออกเลขที่จริงทันที"
            />
            <nav aria-label="สถานะ" className="mb-4 flex flex-wrap gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t}
                        href={`?${new URLSearchParams({ status: t, ...(sp.q ? { q: sp.q } : {}), ...(sp.type ? { type: sp.type } : {}) })}`}
                        aria-current={t === status ? "page" : undefined}
                        className="rounded-full border border-border px-4 py-2 text-sm aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                    >
                        {TAX_STATUS[t]!.label}
                    </Link>
                ))}
                <Link href="/admin/tax-invoices" className="ms-auto self-center text-sm text-primary hover:underline">
                    ใบกำกับที่ออกแล้วทั้งหมด →
                </Link>
                <Link href="/admin/settings/tax" className="self-center text-sm text-primary hover:underline">
                    ตั้งค่าภาษี / ยอดขั้นต่ำ →
                </Link>
            </nav>
            <SearchBar q={sp.q} placeholder="ค้นชื่อผู้ซื้อหรือเลขผู้เสียภาษี">
                <input type="hidden" name="status" value={status} />
                <Select
                    name="type"
                    label="ประเภทผู้ขอ"
                    value={sp.type}
                    options={[
                        { value: "company", label: "นิติบุคคล" },
                        { value: "person", label: "บุคคลธรรมดา" },
                    ]}
                />
            </SearchBar>
            {items.length === 0 && (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    ไม่มีรายการในสถานะนี้
                </p>
            )}
            <ul className="grid gap-4 lg:grid-cols-2">
                {items.map((r) => (
                    <TaxRequestCard key={r.id} r={r} itemNames={item_names} />
                ))}
            </ul>
            <TaxLateRequest />
        </>
    );
}
