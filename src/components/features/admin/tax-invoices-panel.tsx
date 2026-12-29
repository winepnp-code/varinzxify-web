import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { taxApi } from "@/lib/api/endpoints";

import { monthLabel } from "./tax-summary";
import { DataTable, ExportButton, Pager, SearchBar, Select, thb } from "./ui";

const day = (iso: string) => new Date(iso).toLocaleDateString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });

/**
 * แท็บ "ใบที่ออกแล้ว" ของหน้าภาษี (app/admin/tax/page.tsx) — ใบเต็มรูปทุกใบ รวมที่ยกเลิก: ใคร เลขผู้เสียภาษีอะไร ได้ใบไหน
 *   ข้อมูล: API GET /admin/tax/invoices (varinzxify-api/src/modules/invoices/tax.service.ts issued)
 *   เดือนใช้ตัวเดียวกับยอดสรุปด้านบน (ไม่เลือก = ทุกเดือน) · CSV: /admin/export/tax-invoices ตามตัวกรองเดียวกัน
 */
export default async function TaxInvoicesPanel({ sp }: { sp: Record<string, string | undefined> }) {
    const filter = { q: sp.q, month: sp.month, status: sp.status, type: sp.type };
    const { items, meta } = await taxApi.issued({ ...filter, page: sp.page });
    const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v) as [string, string][]);
    return (
        <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                    {sp.month ? `ใบของเดือน${monthLabel(sp.month)}` : "ใบทุกเดือน"} รวมใบที่ยกเลิก (เก็บไว้เป็นหลักฐาน)
                    {sp.month && (
                        <Link href="?tab=invoices" className="ms-2 text-primary hover:underline">
                            ดูทุกเดือน
                        </Link>
                    )}
                </p>
                <ExportButton href={`/admin/export/tax-invoices?${query}`} />
            </div>
            <SearchBar q={sp.q} placeholder="ค้นชื่อผู้ซื้อ เลขผู้เสียภาษี หรือเลขที่ใบ">
                <input type="hidden" name="tab" value="invoices" />
                {sp.month && <input type="hidden" name="month" value={sp.month} />}
                <Select
                    name="status"
                    label="สถานะ"
                    value={sp.status}
                    options={[
                        { value: "active", label: "ใช้งาน" },
                        { value: "voided", label: "ยกเลิกแล้ว" },
                    ]}
                />
                <Select
                    name="type"
                    label="ประเภทผู้ซื้อ"
                    value={sp.type}
                    options={[
                        { value: "company", label: "นิติบุคคล" },
                        { value: "person", label: "บุคคลธรรมดา" },
                    ]}
                />
            </SearchBar>
            <DataTable
                rows={items}
                empty="ไม่พบใบกำกับภาษี"
                columns={[
                    {
                        label: "เลขที่ / วันที่",
                        cell: (r) => (
                            <>
                                {r.voided_at ? (
                                    <span className="tabular-nums line-through">{r.invoice_no}</span>
                                ) : (
                                    <Link
                                        href={`/account/tax-invoices/${r.id}`}
                                        className="tabular-nums text-primary hover:underline"
                                    >
                                        {r.invoice_no}
                                    </Link>
                                )}
                                <span className="block text-xs text-muted-foreground">{day(r.issued_at)}</span>
                            </>
                        ),
                    },
                    {
                        label: "ผู้ซื้อ",
                        cell: (r) => (
                            <>
                                {r.buyer_name}
                                {r.user && (
                                    <Link
                                        href={`/admin/customers/${r.user.id}`}
                                        className="block text-xs text-primary hover:underline"
                                    >
                                        {r.user.customer_code}
                                    </Link>
                                )}
                            </>
                        ),
                    },
                    {
                        label: "เลขผู้เสียภาษี",
                        cell: (r) => (
                            <>
                                <span className="tabular-nums">{r.buyer_tax_id ?? "ไม่ระบุ"}</span>
                                <span className="block text-xs text-muted-foreground">
                                    {r.buyer_type === "person" ? "บุคคลธรรมดา" : r.buyer_branch}
                                </span>
                            </>
                        ),
                    },
                    { label: "ก่อน VAT", cell: (r) => thb(r.subtotal_satang) },
                    { label: "VAT", cell: (r) => thb(r.vat_satang) },
                    { label: "รวม", cell: (r) => thb(r.total_satang) },
                    {
                        label: "สถานะ",
                        cell: (r) => (
                            <>
                                <Badge tone={r.voided_at ? "peach" : "mint"}>{r.voided_at ? "ยกเลิก" : "ใช้งาน"}</Badge>
                                {r.void_reason && (
                                    <span className="block text-xs text-muted-foreground">{r.void_reason}</span>
                                )}
                            </>
                        ),
                    },
                ]}
            />
            <Pager meta={meta} params={{ tab: "invoices", ...filter }} />
        </>
    );
}
