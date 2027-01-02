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
import { MemberManage, type MemberBrief } from "@/components/features/admin/member-manage";
import { mainRole, memberAccess } from "@/components/features/admin/member-role";
import { Avatar } from "@/components/features/account/avatar";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff, staffData } from "@/lib/auth";
import { avatarUrl } from "@/lib/storage-url";

export const metadata = { title: "สมาชิก" };
type Row = {
    id: string;
    customer_code: string;
    username: string | null;
    display_name: string | null;
    email: string | null;
    phone: string | null;
    avatar_path: string | null;
    roles: string[];
    stars: number;
    balance_satang: number;
    banned_at: string | null;
    total_spent_satang: number;
    order_count: number;
    created_at: string;
};

const nameOf = (r: Row) => (r.username ? `@${r.username}` : (r.display_name ?? r.customer_code));
/** ข้อมูลย่อที่ส่งให้แผงจัดการ (member-manage.tsx) */
const brief = (r: Row): MemberBrief => ({
    id: r.id,
    name: nameOf(r),
    customer_code: r.customer_code,
    email: r.email,
    avatar: avatarUrl(r.avatar_path),
    roles: r.roles,
    balance_satang: r.balance_satang,
    banned: Boolean(r.banned_at),
});

export default async function AdminCustomers({ searchParams }: { searchParams: SP }) {
    const sp = flat(await searchParams);
    const { items, meta } = await staffData("customers.read", adminApi.customers(sp));
    const actor = await requireStaff("customers.read");
    return (
        <>
            <AdminHeader
                title="รายชื่อสมาชิก"
                subtitle={`ทั้งหมด ${meta.total.toLocaleString("th-TH")} คน · กด "จัดการ" เพื่อปรับยอดเงิน เปลี่ยนตำแหน่ง หรือลบ · กดชื่อเพื่อดูข้อมูลทั้งหมด`}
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
                    {
                        label: "สมาชิก",
                        cell: (r) => (
                            <span className="flex items-center gap-3">
                                <Avatar
                                    src={avatarUrl(r.avatar_path)}
                                    name={r.username ?? r.display_name ?? "?"}
                                    className="size-9"
                                />
                                <span className="flex min-w-0 flex-col">
                                    {/* ชื่อหลัก = @username (ใช้เข้าสู่ระบบ) · บรรทัดรอง = อีเมล/เบอร์ + รหัสลูกค้า */}
                                    <span className="font-medium">{nameOf(r)}</span>
                                    <span className="text-xs font-normal text-muted-foreground wrap-anywhere">
                                        {r.email ?? r.phone ?? "ไม่มีอีเมล"}
                                    </span>
                                    <span className="text-xs font-normal text-muted-foreground">{r.customer_code}</span>
                                </span>
                            </span>
                        ),
                    },
                    {
                        label: "ตำแหน่ง",
                        cell: (r) => {
                            const role = mainRole(r.roles);
                            return (
                                <span className="flex flex-wrap gap-1 max-md:justify-end">
                                    <Badge tone={role.tone}>{role.label}</Badge>
                                    {r.banned_at && <StatusBadge value="banned" label="ถูกระงับ" />}
                                </span>
                            );
                        },
                    },
                    {
                        label: "ยอดเงินคงเหลือ",
                        className: "whitespace-nowrap",
                        cell: (r) => <MemberManage part="balance" member={brief(r)} access={memberAccess(actor, r)} />,
                    },
                    {
                        label: "ยอดซื้อสะสม",
                        className: "whitespace-nowrap",
                        cell: (r) => (
                            <span className="tabular-nums">
                                {thb(r.total_spent_satang)}
                                <span className="block text-xs text-muted-foreground">
                                    {r.order_count} คำสั่งซื้อ · {r.stars.toLocaleString("th-TH")} ดาว
                                </span>
                            </span>
                        ),
                    },
                    { label: "สมัครเมื่อ", cell: (r) => dt(r.created_at) },
                    {
                        label: "",
                        cell: (r) => <MemberManage part="actions" member={brief(r)} access={memberAccess(actor, r)} />,
                    },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
