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
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
                <table className="w-full text-sm">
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
                                        <td key={code} className="px-4 py-3 text-center">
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
