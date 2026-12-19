import { ADMIN_MENU } from "@/components/features/admin/admin-menu";
import { AdminHeader } from "@/components/features/admin/ui";
import SecretaryDesk from "@/components/features/secretary/admin-desk";
import { secretaryApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "เลขาส่วนตัว" };

export default async function SecretaryPage() {
    const actor = await requireStaff();
    const initial = await secretaryApi.admin();
    // ลิงก์ให้เลขาแนะนำ: แตกแท็บเป็นรายการ (ชื่อรายการ · ชื่อแท็บ) ตามสิทธิ์ของผู้ใช้ ← admin-menu.ts
    const groups = ADMIN_MENU.map(({ group, items }) => ({
        group,
        items: items.flatMap((i) => {
            if (i.soon) return [];
            if (i.tabs)
                return i.tabs
                    .filter((t) =>
                        typeof t.permission === "string"
                            ? actor.permissions.has(t.permission)
                            : t.permission.some((p) => actor.permissions.has(p)),
                    )
                    .map((t) => ({ href: t.href, label: `${i.label} · ${t.label}` }));
            return i.href && (!i.permission || actor.permissions.has(i.permission))
                ? [{ href: i.href, label: i.label }]
                : [];
        }),
    })).filter(({ items }) => items.length > 0);

    return (
        <>
            <AdminHeader title="เลขาส่วนตัว" subtitle="ดูยอดขาย เช็กออเดอร์และสต็อก หรือถามเรื่องงานในร้าน" />
            {/* super admin ได้ตัวละครพิเศษ เลดี้สการ์เล็ต (secretary/scarlet.ts) */}
            <SecretaryDesk
                initial={initial}
                groups={groups}
                ownerId={actor.userId}
                vip={actor.roles.includes("super_admin")}
            />
        </>
    );
}
