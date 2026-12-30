import { ADMIN_MENU } from "@/components/features/admin/admin-menu";
import { AdminHeader } from "@/components/features/admin/ui";
import SecretaryDesk from "@/components/features/secretary/admin-desk";
import { secretaryApi } from "@/lib/api/endpoints";
import { type Actor, requireStaff } from "@/lib/auth";
import { topupClosed } from "@/lib/channels";
import { getSettings } from "@/lib/data";

export const metadata = { title: "เลขาส่วนตัว" };

export default async function SecretaryPage() {
    const actor = await requireStaff();
    const [initial, settings] = await Promise.all([secretaryApi.admin(), getSettings()]);
    // เว็บเช่าไม่มีหน้า wePAY และ API เว็บเช่า → ไม่แนะนำลิงก์ที่เปิดไม่ได้ (เงื่อนไขเดียวกับ admin/layout.tsx)
    const has = (only: "topup" | "main") => (only === "main" ? !settings.rental : !topupClosed(settings));
    // ลิงก์ให้เลขาแนะนำ: แตกแท็บเป็นรายการ (ชื่อรายการ · ชื่อแท็บ) ตามสิทธิ์ของผู้ใช้ ← admin-menu.ts
    const groups = ADMIN_MENU.map(({ group, items }) => ({
        group,
        items: items.flatMap((i) => {
            if (i.soon || (i.only && !has(i.only))) return [];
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
            {/* ตัวละครพิเศษ เลดี้สการ์เล็ต (secretary/scarlet.ts) ล็อกไว้บัญชีเดียว ← ownsScarlet() ด้านล่าง */}
            <SecretaryDesk initial={initial} groups={groups} ownerId={actor.userId} vip={ownsScarlet(actor)} />
        </>
    );
}

// เจ้าของตัวละครพิเศษมีบัญชีเดียว: super admin ที่ user id หรืออีเมลตรงกับ env SCARLET_OWNER (ฝั่งเซิร์ฟเวอร์เท่านั้น)
// ไม่ได้ตั้ง env = ไม่มีใครเลือกได้ · ตั้งค่าใน .env.local และ Vercel (โปรเจกต์ varinzxify-web)
function ownsScarlet(actor: Actor) {
    const owner = process.env.SCARLET_OWNER?.trim().toLowerCase();
    if (!owner || !actor.roles.includes("super_admin")) return false;
    return owner === actor.userId.toLowerCase() || owner === actor.email?.trim().toLowerCase();
}
