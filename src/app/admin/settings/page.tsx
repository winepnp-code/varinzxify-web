import Link from "next/link";

import EmailSettings from "@/components/features/admin/email-settings";
import NethinatSettings from "@/components/features/admin/nethinat-settings";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "อีเมลและการเชื่อมต่อ" };

/** อีเมลถึงลูกค้า + เครดิต Nethinat · ค่าตั้งของเรื่องอื่นอยู่เป็นแท็บในเมนูของเรื่องนั้น (admin-menu.ts) */
export default async function AdminSettings() {
    const actor = await requireStaff();
    // การ์ดอีเมลถึงลูกค้า (สิทธิ์ settings.manage) → API GET /admin/email
    const canManageSystem = actor.permissions.has("settings.manage");
    const [email, nethinat] = await Promise.all([
        canManageSystem ? adminApi.emailStatus().catch(() => null) : null,
        canManageSystem && actor.roles.includes("super_admin") ? adminApi.nethinatConnection().catch(() => null) : null,
    ]);
    return (
        <>
            <AdminHeader
                title="อีเมลและการเชื่อมต่อ"
                subtitle="การส่งอีเมลถึงลูกค้า และบริการภายนอกที่ร้านต่อไว้"
            />
            {email && <EmailSettings provider={email.provider} from={email.from} />}
            {nethinat && (
                <>
                    <Link href="/admin/line-stickers" className="mb-3 inline-block text-sm font-semibold text-primary hover:underline">จัดการสินค้าและราคาสติกเกอร์ LINE</Link>
                    <NethinatSettings configured={nethinat.configured} lowBalanceBaht={nethinat.low_balance_baht} />
                </>
            )}
            {!email && !nethinat && (
                <p className="text-sm text-muted-foreground">
                    ยังไม่มีข้อมูลให้แสดง · บัญชีนี้อาจไม่มีสิทธิ์ หรือเชื่อมต่อระบบไม่สำเร็จ ลองโหลดหน้านี้ใหม่
                </p>
            )}
        </>
    );
}
