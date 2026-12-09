import { ADMIN_MENU } from "@/components/features/admin/admin-menu";
import { AdminHeader } from "@/components/features/admin/ui";
import SecretaryDesk from "@/components/features/secretary/admin-desk";
import { secretaryApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "เลขาส่วนตัว" };

export default async function SecretaryPage() {
    const actor = await requireStaff();
    const initial = await secretaryApi.admin();
    const groups = ADMIN_MENU.map(({ group, items }) => ({
        group,
        items: items
            .filter(({ permission }) => actor.permissions.has(permission))
            .map(({ href, label }) => ({ href, label })),
    })).filter(({ items }) => items.length > 0);

    return (
        <>
            <AdminHeader title="เลขาส่วนตัว" subtitle="คุยเรื่องร้าน ดูตัวอย่างคิวงาน และตั้งค่าผู้ช่วยหน้าร้าน" />
            <SecretaryDesk initial={initial} groups={groups} ownerId={actor.userId} />
        </>
    );
}
