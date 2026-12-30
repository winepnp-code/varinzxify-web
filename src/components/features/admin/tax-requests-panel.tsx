import Link from "next/link";

import { taxApi } from "@/lib/api/endpoints";
import { TAX_STATUS } from "@/lib/tax";

import TaxRequestCard from "./tax-request-card";
import { TaxIssue } from "./tax-issue";
import { TaxLateRequest } from "./tax-late-request";
import { SearchBar, Select } from "./ui";

const TABS = ["pending", "needs_changes", "approved", "emailed", "voided", "rejected", "cancelled"] as const;

/**
 * แท็บ "คำขอ" ของหน้าภาษี (app/admin/tax/page.tsx) — ทุกสถานะ เริ่มที่รอตรวจ (= ที่ระบบออกให้เองไม่ได้ การ์ดบอกเหตุผล)
 *   ข้อมูล: API GET /admin/tax/requests?status= (varinzxify-api/src/modules/invoices/tax.service.ts queue)
 *   การ์ด: tax-request-card.tsx · ปุ่มตรวจ: tax-review.tsx · ออกให้ลูกค้าที่ติดต่อร้าน: tax-issue.tsx · เปิดให้ตัวแทนขอย้อนหลัง: tax-late-request.tsx
 */
export default async function TaxRequestsPanel({ sp }: { sp: Record<string, string | undefined> }) {
    const status = TABS.find((t) => t === sp.status) ?? "pending";
    const { items, item_names } = await taxApi.queue(status, sp.q, sp.type);
    const keep = (extra: Record<string, string>) =>
        `?${new URLSearchParams({ ...extra, ...(sp.month ? { month: sp.month } : {}), ...(sp.q ? { q: sp.q } : {}), ...(sp.type ? { type: sp.type } : {}) })}`;
    return (
        <>
            <p className="mb-3 text-sm text-muted-foreground">
                บริษัทที่ชื่อผู้โอนตรงและยอดถึงขั้นต่ำ ระบบออกให้เอง นอกนั้นตรวจที่นี่ · ปฏิเสธเพราะยอดน้อยหรือเป็นบุคคลธรรมดาไม่ได้
                (ประมวลรัษฎากร ม.86)
            </p>
            <div className="mb-4">
                <TaxIssue />
            </div>
            <nav aria-label="สถานะ" className="mb-4 flex flex-wrap gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t}
                        href={keep({ tab: "requests", status: t })}
                        aria-current={t === status ? "page" : undefined}
                        className="rounded-full border border-border px-4 py-1.5 text-sm aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                    >
                        {TAX_STATUS[t]!.label}
                    </Link>
                ))}
            </nav>
            <SearchBar q={sp.q} placeholder="ค้นชื่อผู้ซื้อหรือเลขผู้เสียภาษี">
                <input type="hidden" name="tab" value="requests" />
                <input type="hidden" name="status" value={status} />
                {sp.month && <input type="hidden" name="month" value={sp.month} />}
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
