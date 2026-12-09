import Link from "next/link";

import { AdminHeader, DataTable, dt, flat, Pager, type SP, StatusBadge } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "แพ็กเกจและวันหมดอายุ" };
type Row = {
    id: string;
    starts_at: string;
    expires_at: string;
    status: string;
    customer: { customer_code: string } | null;
    variant: { name: string; product: { name: string } };
};

export default async function AdminSubscriptions({ searchParams }: { searchParams: SP }) {
    await requireStaff("orders.manage");
    const sp = flat(await searchParams);
    const { items, meta } = await adminApi.subscriptions(sp);
    return (
        <>
            <AdminHeader
                title="แพ็กเกจและวันหมดอายุ"
                subtitle="ระบบส่งอีเมลเตือนต่ออายุก่อนหมด 3 วันอัตโนมัติ"
                actions={
                    <Link
                        href={sp.expiring ? "?" : "?expiring=1"}
                        className="rounded-full border border-border px-4 py-2 text-sm"
                    >
                        {sp.expiring ? "ดูทั้งหมด" : "ใกล้หมดใน 7 วัน"}
                    </Link>
                }
            />
            <DataTable<Row>
                rows={items as unknown as Row[]}
                columns={[
                    { label: "ลูกค้า", cell: (r) => r.customer?.customer_code ?? "—" },
                    { label: "แพ็กเกจ", cell: (r) => `${r.variant.product.name} · ${r.variant.name}` },
                    { label: "เริ่ม", cell: (r) => dt(r.starts_at) },
                    { label: "หมดอายุ", cell: (r) => dt(r.expires_at) },
                    { label: "สถานะ", cell: (r) => <StatusBadge value={r.status} /> },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
