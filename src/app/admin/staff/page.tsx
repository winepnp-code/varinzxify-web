import { grantRole, grantRoleForm } from "@/app/actions/admin";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { AdminHeader, DataTable, dt, StatusBadge } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff, staffData } from "@/lib/auth";

export const metadata = { title: "ผู้ดูแลหลังบ้าน" };
const ROLE: Record<string, string> = {
    super_admin: "Super Admin",
    admin: "Admin",
    secretary: "เลขา",
    staff: "Staff (ไม่มีสิทธิ์เข้าหลังบ้าน)",
};

export default async function AdminStaff() {
    const rows = await staffData("staff.manage", adminApi.staff());
    const actor = await requireStaff("staff.manage");
    return (
        <>
            <AdminHeader title="ผู้ดูแลหลังบ้าน" subtitle="ให้หรือถอนสิทธิ์ Admin/เลขาแก่บัญชีสมาชิก (2FA บังคับเฉพาะ super admin)" />
            <section className="mb-6 rounded-2xl border border-border bg-card shadow-sm p-5">
                <ActionForm
                    action={grantRoleForm}
                    submit="บันทึก"
                    inline
                    fields={[
                        { name: "code", label: "รหัสลูกค้า", required: true, placeholder: "VZX-0000001" },
                        {
                            name: "role",
                            label: "บทบาท",
                            type: "select",
                            options: [
                                { value: "secretary", label: "เลขา" },
                                { value: "admin", label: "Admin" },
                            ],
                        },
                        {
                            name: "action",
                            label: "การกระทำ",
                            type: "select",
                            options: [
                                { value: "grant", label: "ให้สิทธิ์" },
                                { value: "revoke", label: "ถอนสิทธิ์" },
                            ],
                        },
                    ]}
                />
            </section>
            <DataTable
                rows={rows}
                columns={[
                    { label: "รหัส", cell: (r) => r.profile.customer_code },
                    { label: "ชื่อ", cell: (r) => r.profile.display_name ?? "—" },
                    {
                        label: "บทบาท",
                        cell: (r) => <StatusBadge value="processing" label={ROLE[r.role_code] ?? r.role_code} />,
                    },
                    { label: "ตั้งแต่", cell: (r) => dt(r.granted_at) },
                    {
                        label: "",
                        cell: (r) =>
                            r.role_code === "super_admin" || r.user_id === actor.userId ? null : (
                                <ActionButton
                                    action={grantRole.bind(
                                        null,
                                        r.profile.customer_code,
                                        r.role_code as "admin" | "secretary" | "staff",
                                        false,
                                    )}
                                    label="ถอนสิทธิ์"
                                    confirm="ยืนยันถอนสิทธิ์"
                                />
                            ),
                    },
                ]}
            />
        </>
    );
}
