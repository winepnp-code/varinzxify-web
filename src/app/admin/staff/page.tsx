import { grantRole, grantRoleForm } from "@/app/actions/admin";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { AdminHeader, DataTable, dt, StatusBadge } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "พนักงาน" };
const ROLE: Record<string, string> = { super_admin: "Super Admin", admin: "Admin", staff: "Staff" };

export default async function AdminStaff() {
    const actor = await requireStaff("staff.manage");
    const rows = await adminApi.staff();
    return (
        <>
            <AdminHeader
                title="พนักงาน"
                subtitle="ให้สิทธิ์ด้วยรหัสลูกค้า (พนักงานต้องสมัครสมาชิกและเปิด 2FA ก่อน) · Super Admin กำหนดผ่านฐานข้อมูลเท่านั้น"
            />
            <section className="mb-6 rounded-xl border border-border bg-card p-5">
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
                                { value: "staff", label: "Staff" },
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
                                        r.role_code as "admin" | "staff",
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
