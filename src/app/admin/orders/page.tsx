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
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "คำสั่งซื้อ" };
type Row = {
    id: string;
    order_no: string;
    email: string;
    status: string;
    amount_satang: number;
    payment_method: string;
    created_at: string;
};

export default async function AdminOrders({ searchParams }: { searchParams: SP }) {
    await requireStaff("orders.manage");
    const sp = flat(await searchParams);
    const { items, meta } = await adminApi.orders(sp);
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
            <SearchBar q={sp.q} placeholder="เลขคำสั่งซื้อหรืออีเมล" guide="orders.search">
                <Select
                    name="status"
                    label="สถานะ"
                    guide="orders.status"
                    value={sp.status}
                    options={Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))}
                />
            </SearchBar>
            <DataTable<Row>
                rows={items as Row[]}
                rowHref={(r) => `/admin/orders/${r.id}`}
                columns={[
                    { label: "เลขที่", cell: (r) => r.order_no },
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
