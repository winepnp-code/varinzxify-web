import { AdminHeader, DataTable, ExportButton, flat, type SP, thb } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "รายงาน" };
const iso = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

export default async function AdminReports({ searchParams }: { searchParams: SP }) {
    const actor = await requireStaff("reports.read");
    const sp = flat(await searchParams);
    const to = /^\d{4}-\d{2}-\d{2}$/.test(sp.to ?? "") ? sp.to! : iso(new Date());
    const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.from ?? "") ? sp.from! : iso(new Date(Date.now() - 29 * 86_400_000));
    const r = await adminApi.salesReport({ from, to });
    const sum = r.daily.reduce(
        (a, d) => ({
            sales: a.sales + d.sales_satang,
            orders: a.orders + d.orders,
            discount: a.discount + d.discount_satang,
            cost: a.cost + (d.cost_satang ?? 0),
        }),
        { sales: 0, orders: 0, discount: 0, cost: 0 },
    );
    const cards = [
        { l: "ยอดขาย", v: thb(sum.sales) },
        { l: "คำสั่งซื้อ", v: sum.orders.toLocaleString("th-TH") },
        { l: "ส่วนลดรวม", v: thb(sum.discount) },
        ...(r.showCost
            ? [
                  { l: "ต้นทุน", v: thb(sum.cost) },
                  { l: "กำไรขั้นต้น", v: thb(sum.sales - sum.cost) },
                  { l: "อัตรากำไร", v: sum.sales ? `${(((sum.sales - sum.cost) / sum.sales) * 100).toFixed(1)}%` : "—" },
              ]
            : []),
    ];
    return (
        <>
            <AdminHeader
                title={r.showCost ? "รายงานยอดขาย ต้นทุน และกำไร" : "รายงานยอดขาย"}
                subtitle={`${from} ถึง ${to} (เวลาไทย) · นับเฉพาะคำสั่งซื้อที่ชำระแล้ว`}
                actions={
                    actor.permissions.has("orders.manage") && (
                        <ExportButton href={`/admin/export/orders?from=${from}&to=${to}`} />
                    )
                }
            />
            <form className="mb-6 flex flex-wrap items-end gap-2 text-sm">
                <label className="flex flex-col gap-1">
                    ตั้งแต่
                    <input
                        type="date"
                        name="from"
                        defaultValue={from}
                        className="h-11 rounded-md border border-input bg-card px-3"
                    />
                </label>
                <label className="flex flex-col gap-1">
                    ถึง
                    <input
                        type="date"
                        name="to"
                        defaultValue={to}
                        className="h-11 rounded-md border border-input bg-card px-3"
                    />
                </label>
                <button type="submit" className="h-11 rounded-full bg-foreground px-5 text-background">
                    ดูรายงาน
                </button>
            </form>
            <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
                {cards.map((c) => (
                    <div key={c.l} className="rounded-xl border border-border bg-card p-4">
                        <p className="text-xs text-muted-foreground">{c.l}</p>
                        <p className="mt-1 font-display text-lg">{c.v}</p>
                    </div>
                ))}
            </div>
            <h2 className="mb-3 text-lg">รายวัน</h2>
            <DataTable
                rows={r.daily}
                empty="ไม่มียอดขายในช่วงนี้"
                columns={[
                    { label: "วันที่", cell: (d) => d.day },
                    { label: "คำสั่งซื้อ", cell: (d) => d.orders },
                    { label: "ชิ้น", cell: (d) => d.items },
                    { label: "ยอดขาย", cell: (d) => thb(d.sales_satang) },
                    { label: "ส่วนลด", cell: (d) => thb(d.discount_satang) },
                    ...(r.showCost
                        ? [
                              { label: "ต้นทุน", cell: (d: (typeof r.daily)[number]) => thb(d.cost_satang) },
                              {
                                  label: "กำไร",
                                  cell: (d: (typeof r.daily)[number]) => thb(d.sales_satang - (d.cost_satang ?? 0)),
                              },
                          ]
                        : []),
                ]}
            />
            <h2 className="mb-3 mt-8 text-lg">ตามสินค้า</h2>
            <DataTable
                rows={r.products}
                empty="—"
                columns={[
                    { label: "สินค้า", cell: (p) => `${p.product_name} · ${p.variant_name}` },
                    { label: "จำนวน", cell: (p) => p.quantity },
                    { label: "ยอดขาย", cell: (p) => thb(p.sales_satang) },
                    ...(r.showCost
                        ? [
                              { label: "ต้นทุน", cell: (p: (typeof r.products)[number]) => thb(p.cost_satang) },
                              {
                                  label: "กำไร",
                                  cell: (p: (typeof r.products)[number]) => thb(p.sales_satang - (p.cost_satang ?? 0)),
                              },
                          ]
                        : []),
                ]}
            />
        </>
    );
}
