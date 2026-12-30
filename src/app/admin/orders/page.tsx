import { ORDER_STATUS } from "@/components/features/account/order-list";
import {
    AdminHeader,
    DataTable,
    dt,
    ExportButton,
    flat,
    Pager,
    SearchBar,
    Select,
    type SP,
    StatusBadge,
    thb,
} from "@/components/features/admin/ui";
import { OrderGroupBadges, OrderGroupTabs } from "@/components/ui/order-group-tabs";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { adminOrderTabs } from "@/lib/order-groups";

export const metadata = { title: "คำสั่งซื้อ" };
type Row = Awaited<ReturnType<typeof adminApi.orders>>["items"][number];

export default async function AdminOrders({ searchParams }: { searchParams: SP }) {
    await requireStaff("orders.manage");
    const sp = flat(await searchParams);
    const { items, meta } = await adminApi.orders(sp);
    // แท็บหมวด: เก็บคำค้น/สถานะเดิมไว้ แต่กลับไปหน้า 1
    const tabs = adminOrderTabs(await getSettings());
    const group = tabs.find((t) => t.key === sp.group)?.key ?? "";
    const tabHref = (key: string) => {
        const q = new URLSearchParams();
        for (const [k, v] of Object.entries({ group: key, q: sp.q, status: sp.status })) if (v) q.set(k, v);
        return `/admin/orders${q.size ? `?${q}` : ""}`;
    };
    const today = new Date().toISOString().slice(0, 10);
    const monthAgo = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
    return (
        <>
            <AdminHeader
                title="คำสั่งซื้อ"
                // guide="..." = จุดที่คู่มือ "พาไปดู" ชี้ (src/content/guides/admin/sales.ts)
                actions={
                    <ExportButton href={`/admin/export/orders?from=${monthAgo}&to=${today}`} guide="orders.export" />
                }
            />
            <div data-guide="orders.groups">
                <OrderGroupTabs tabs={tabs} active={group} href={tabHref} className="mb-3" />
            </div>
            <SearchBar q={sp.q} placeholder="เลขคำสั่งซื้อหรืออีเมล" guide="orders.search">
                {group && <input type="hidden" name="group" value={group} />}
                <Select
                    name="status"
                    label="สถานะ"
                    guide="orders.status"
                    value={sp.status}
                    options={Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))}
                />
            </SearchBar>
            <DataTable<Row>
                rows={items}
                empty="ไม่มีคำสั่งซื้อในหมวดหรือตัวกรองนี้"
                rowHref={(r) => `/admin/orders/${r.id}`}
                columns={[
                    { label: "เลขที่", cell: (r) => r.order_no },
                    {
                        label: "สินค้า",
                        cell: (r) => (
                            <div className="flex min-w-0 flex-col gap-1 max-md:items-end">
                                <span className="line-clamp-2 max-w-72">
                                    {r.items[0]?.name ?? (r.kind === "membership" ? "สมาชิก VIP" : "—")}
                                    {r.items.length > 1 && ` และอีก ${r.items.length - 1} รายการ`}
                                </span>
                                <span className="flex flex-wrap gap-1 empty:hidden max-md:justify-end">
                                    <OrderGroupBadges items={r.items} admin />
                                </span>
                            </div>
                        ),
                    },
                    { label: "อีเมล", cell: (r) => r.email },
                    { label: "ยอด", cell: (r) => thb(r.amount_satang) },
                    { label: "ช่องทาง", cell: (r) => r.payment_method },
                    {
                        label: "สถานะ",
                        cell: (r) => <StatusBadge value={r.status} label={ORDER_STATUS[r.status]?.label} />,
                    },
                    { label: "เวลา", cell: (r) => dt(r.created_at) },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
