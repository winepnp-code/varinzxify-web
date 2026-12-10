import {
    AdminHeader,
    DataTable,
    dt,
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

export const metadata = { title: "สมาชิก" };
type Row = {
    id: string;
    customer_code: string;
    username: string | null;
    display_name: string | null;
    email: string | null;
    phone: string | null;
    stars: number;
    balance_satang: number;
    banned_at: string | null;
    total_spent_satang: number;
    order_count: number;
    created_at: string;
};

export default async function AdminCustomers({ searchParams }: { searchParams: SP }) {
    await requireStaff("customers.read");
    const sp = flat(await searchParams);
    const { items, meta } = await adminApi.customers(sp);
    return (
        <>
            <AdminHeader
                title="รายชื่อสมาชิก"
                subtitle={`ทั้งหมด ${meta.total.toLocaleString("th-TH")} คน · กดที่แถวเพื่อดู แก้ไข ปรับยอดเงิน หรือระงับบัญชี`}
            />
            <SearchBar q={sp.q} placeholder="VZX-000123 / @ชื่อผู้ใช้ / ชื่อ / อีเมล / เบอร์">
                <Select
                    name="status"
                    value={sp.status}
                    label="สถานะ"
                    options={[
                        { value: "active", label: "ใช้งานได้" },
                        { value: "banned", label: "ถูกระงับ" },
                    ]}
                />
            </SearchBar>
            <DataTable<Row>
                rows={items as Row[]}
                rowHref={(r) => `/admin/customers/${r.id}`}
                columns={[
                    { label: "รหัสลูกค้า", cell: (r) => r.customer_code },
                    {
                        label: "สมาชิก",
                        cell: (r) => (
                            <span className="flex flex-col">
                                {/* ชื่อหลัก = @username (ใช้เข้าสู่ระบบ) · บรรทัดรอง = ชื่อที่แสดง + อีเมล */}
                                <span className="font-medium">
                                    {r.username ? (
                                        <span className="text-primary">@{r.username}</span>
                                    ) : (
                                        (r.display_name ?? "—")
                                    )}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {[r.username ? r.display_name : null, r.email ?? r.phone]
                                        .filter(Boolean)
                                        .join(" · ") || "—"}
                                </span>
                            </span>
                        ),
                    },
                    {
                        label: "ยอดเงินคงเหลือ",
                        cell: (r) => (
                            <span className="font-medium tabular-nums text-primary">{thb(r.balance_satang)}</span>
                        ),
                    },
                    {
                        label: "ยอดซื้อสะสม",
                        cell: (r) => (
                            <span className="tabular-nums">
                                {thb(r.total_spent_satang)}
                                <span className="block text-xs text-muted-foreground">{r.order_count} คำสั่งซื้อ</span>
                            </span>
                        ),
                    },
                    { label: "ดาว", cell: (r) => r.stars.toLocaleString("th-TH") },
                    {
                        label: "สถานะ",
                        cell: (r) =>
                            r.banned_at ? (
                                <StatusBadge value="banned" label="ถูกระงับ" />
                            ) : (
                                <StatusBadge value="active" label="ใช้งานได้" />
                            ),
                    },
                    { label: "สมัครเมื่อ", cell: (r) => dt(r.created_at) },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
