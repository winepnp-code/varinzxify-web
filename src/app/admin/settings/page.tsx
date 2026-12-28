import Link from "next/link";

import EmailSettings from "@/components/features/admin/email-settings";
import NethinatSettings from "@/components/features/admin/nethinat-settings";
import { SETTING_GROUPS, SETTING_META } from "@/components/features/admin/settings-meta";
import { AdminHeader, flat, type SP } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { topupClosed } from "@/lib/channels";
import { getSettings } from "@/lib/data";
import { settingPermission } from "@/lib/validators/access";

export const metadata = { title: "ตั้งค่า" };

export default async function AdminSettings({ searchParams }: { searchParams: SP }) {
    const actor = await requireStaff();
    const sp = flat(await searchParams);
    const group = sp.group === "system" ? "system" : "store";
    const closed = topupClosed(await getSettings()); // เว็บเช่าไม่มี wePAY → ไม่มีการ์ดตั้งค่าเติมเกม
    const keys = SETTING_GROUPS[group].filter(
        (k) => actor.permissions.has(settingPermission(k)) && !(closed && k === "game_topup"),
    );
    // การ์ดอีเมลถึงลูกค้า (เฉพาะกลุ่มระบบ + สิทธิ์ settings.manage) → API GET /admin/email
    const canManageSystem = group === "system" && actor.permissions.has("settings.manage");
    const [email, nethinat] = await Promise.all([
        canManageSystem ? adminApi.emailStatus().catch(() => null) : null,
        canManageSystem && actor.roles.includes("super_admin") ? adminApi.nethinatConnection().catch(() => null) : null,
    ]);
    return (
        <>
            <AdminHeader
                title={group === "system" ? "ตั้งค่าระบบ" : "ตั้งค่าหน้าร้าน"}
                subtitle="แก้ได้โดยไม่ต้องแก้โค้ด · หน้าร้านอัปเดตทันทีหลังบันทึก"
            />
            {email && <EmailSettings provider={email.provider} from={email.from} />}
            {nethinat && (
                <>
                    <Link href="/admin/line-stickers" className="mb-3 inline-block text-sm font-semibold text-primary hover:underline">จัดการสินค้าและราคาสติกเกอร์ LINE</Link>
                    <NethinatSettings configured={nethinat.configured} lowBalanceBaht={nethinat.low_balance_baht} />
                </>
            )}
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {keys.map((k) => (
                    <li key={k}>
                        <Link
                            href={`/admin/settings/${k}`}
                            className="block h-full rounded-2xl border border-border bg-card shadow-sm p-5 hover:border-primary"
                        >
                            <p className="font-medium">{SETTING_META[k]?.title ?? k}</p>
                            {SETTING_META[k]?.hint && (
                                <p className="mt-1 text-xs text-muted-foreground">{SETTING_META[k]!.hint}</p>
                            )}
                        </Link>
                    </li>
                ))}
            </ul>
            {keys.length === 0 && <p className="text-sm text-muted-foreground">บัญชีนี้ไม่มีสิทธิ์แก้การตั้งค่าในกลุ่มนี้</p>}
        </>
    );
}
