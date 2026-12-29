import Link from "next/link";

import { AdminHeader, DataTable, ExportButton, flat, Pager, SearchBar, Select, type SP, thb } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { taxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ใบกำกับภาษีที่ออกแล้ว" };

const day = (iso: string) => new Date(iso).toLocaleDateString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });

/**
 * ใบกำกับภาษีเต็มรูปที่ออกแล้วทุกใบ รวมที่ยกเลิก: ใคร เลขผู้เสียภาษีอะไร ได้ใบไหน ยอดและ VAT เท่าไร (สิทธิ์ payments.manage)
 *   ข้อมูล: API GET /admin/tax/invoices (varinzxify-api/src/modules/invoices/tax.service.ts issued) · เดือน = วันที่ในใบ
 *   ยอดสรุปของเดือน (ไม่เลือก = เดือนนี้): GET /admin/tax/summary แยกบริษัท/บุคคล/ใบอย่างย่อ ไม่นับซ้ำ
 *   ส่งออก CSV: /admin/export/tax-invoices ตามตัวกรองเดียวกัน · ตรวจ/ยกเลิกใบ: /admin/tax-requests
 */
export default async function AdminTaxInvoices({ searchParams }: { searchParams: SP }) {
    await requireStaff("payments.manage");
    const sp = flat(await searchParams);
    const filter = { q: sp.q, month: sp.month, status: sp.status, type: sp.type };
    const [{ items, meta }, sum] = await Promise.all([
        taxApi.issued({ ...filter, page: sp.page }),
        taxApi.summary(sp.month),
    ]);
    const vatTotal = sum.company.vat_satang + sum.person.vat_satang + sum.abbreviated.vat_satang;
    const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v) as [string, string][]);
    return (
        <>
            <AdminHeader
                title="ใบกำกับภาษีที่ออกแล้ว"
                subtitle="ใบเต็มรูปทุกใบ รวมใบที่ยกเลิก (เก็บไว้เป็นหลักฐาน)"
                actions={
                    <>
                        <Link href="/admin/tax-requests" className="text-sm text-primary hover:underline">
                            คำขอใบกำกับ
                        </Link>
                        <ExportButton href={`/admin/export/tax-invoices?${query}`} />
                    </>
                }
            />
            <section aria-labelledby="tax-sum" className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
                <h2 id="tax-sum" className="mb-3 text-base font-semibold">
                    ยอดสรุป{" "}
                    {new Date(`${sum.month}-01T00:00:00+07:00`).toLocaleDateString("th-TH", {
                        month: "long",
                        year: "numeric",
                        timeZone: "Asia/Bangkok",
                    })}
                </h2>
                <DataTable
                    rows={[
                        { name: "ใบเต็มรูป · บริษัท", ...sum.company },
                        { name: "ใบเต็มรูป · บุคคลธรรมดา", ...sum.person },
                        { name: "ใบอย่างย่อ (ไม่ได้ขอเต็มรูป)", ...sum.abbreviated },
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
                    VAT จากใบที่ใช้งานในเดือนนี้ <strong>{thb(vatTotal)}</strong>{" "}
                    <span className="text-muted-foreground">
                        · ไม่รวมใบเสร็จธรรมดาที่ออกก่อนเปิดใบอย่างย่อ ให้ผู้ทำบัญชีตรวจก่อนยื่นภาษี
                    </span>
                </p>
            </section>
            <SearchBar q={sp.q} placeholder="ค้นชื่อผู้ซื้อ เลขผู้เสียภาษี หรือเลขที่ใบ">
                <input
                    type="month"
                    name="month"
                    aria-label="เดือนของวันที่ในใบ"
                    defaultValue={sp.month}
                    className="h-10 rounded-full border border-input bg-card px-4 text-sm shadow-sm"
                />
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
            <Pager meta={meta} params={filter} />
        </>
    );
}
