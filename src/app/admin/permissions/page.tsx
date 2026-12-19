import { setRolePermission } from "@/app/actions/admin";
import PermissionToggle from "@/components/features/admin/permission-toggle";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "กำหนดสิทธิ์" };
const ROLES = [
    { code: "admin", label: "Admin" },
    { code: "secretary", label: "เลขา" },
] as const;

export default async function AdminPermissions() {
    await requireStaff("staff.manage");
    const { permissions, grants } = await adminApi.permissionMatrix();
    const has = new Set(grants.map((g) => `${g.role_code}:${g.permission_code}`));
    return (
        <>
            <AdminHeader title="กำหนดสิทธิ์" subtitle="สิทธิ์ถูกตรวจที่ Backend และ RLS ทุกครั้ง · Super Admin มีทุกสิทธิ์เสมอ" />
            {/* มือถือ: แต่ละสิทธิ์เป็นการ์ด มีสวิตช์ทีละบทบาท (vz-card-table ใน styles/globals.css) */}
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:shadow-none">
                <table className="vz-card-table w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                        <tr>
                            <th scope="col" className="px-4 py-3">
                                สิทธิ์
                            </th>
                            {ROLES.map(({ code, label }) => (
                                <th key={code} scope="col" className="px-4 py-3 text-center">
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {permissions
                            .filter((p) => p.code !== "staff.manage")
                            .map((p) => (
                                <tr key={p.code}>
                                    <td className="px-4 py-3">
                                        <p className="font-medium">{p.description}</p>
                                        <p className="text-xs text-muted-foreground">{p.code}</p>
                                    </td>
                                    {ROLES.map(({ code, label }) => (
                                        <td key={code} data-label={label} className="px-4 py-3 text-center">
                                            <PermissionToggle
                                                label={`${label} ${p.code}`}
                                                checked={has.has(`${code}:${p.code}`)}
                                                grant={setRolePermission.bind(null, code, p.code, true)}
                                                revoke={setRolePermission.bind(null, code, p.code, false)}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}
