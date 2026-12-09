import Link from "next/link";

import MailInboxCard from "@/components/features/admin/mail-inbox-card";
import { AdminHeader, DataTable } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { mailCodeApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "รับรหัสยืนยัน (อีเมล)" };

const RESULT = {
    found: { label: "พบรหัส", tone: "mint" },
    not_found: { label: "ไม่พบ", tone: "neutral" },
    denied: { label: "ไม่มีสิทธิ์", tone: "peach" },
    error: { label: "ผิดพลาด", tone: "pink" },
} as const;

/**
 * หลังบ้าน "รับรหัสยืนยันจากอีเมล"
 *   กล่องอีเมล IMAP (บันทึกแล้วล็อก): API GET/PUT /admin/mail-codes/inbox → mail-inbox-card.tsx
 *   ประวัติการค้น 100 รายการล่าสุด: API GET /admin/mail-codes/lookups (ดูการสุ่มเดาอีเมล / ใช้ผิด)
 *   เปิด/ปิด + บริการ + สิทธิ์ค้น: /admin/settings/mail_codes · หน้าร้าน /code
 * คู่มือ: varinzxify-api/src/modules/mail-codes/README.md
 */
export default async function AdminMailCodes() {
    const actor = await requireStaff("orders.manage");
    const canSettings = actor.permissions.has("settings.manage");
    const [inbox, lookups] = await Promise.all([
        canSettings ? mailCodeApi.inbox() : Promise.resolve(null),
        mailCodeApi.lookups(),
    ]);

    return (
        <>
            <AdminHeader
                title="รับรหัสยืนยัน (อีเมล)"
                subtitle="ลูกค้าเลือกบริการ + กรอกอีเมลบัญชีที่ซื้อ → ระบบค้นกล่องอีเมลร้าน ส่งกลับเฉพาะรหัส/ลิงก์ยืนยันล่าสุด"
                actions={
                    <div className="flex gap-3 text-sm">
                        <Link href="/code" className="text-primary hover:underline">
                            เปิดหน้าลูกค้า →
                        </Link>
                        {canSettings && (
                            <Link href="/admin/settings/mail_codes" className="text-primary hover:underline">
                                เปิด/ปิด · บริการ · สิทธิ์
                            </Link>
                        )}
                    </div>
                }
            />
            {inbox && <MailInboxCard c={inbox} />}

            <h2 className="mb-2 font-medium">ประวัติการค้นล่าสุด</h2>
            <DataTable
                rows={lookups}
                empty="ยังไม่มีการค้นรหัส"
                columns={[
                    {
                        label: "เวลา",
                        cell: (r) =>
                            new Date(r.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "medium" }),
                    },
                    { label: "บริการ", cell: (r) => r.service },
                    { label: "อีเมล", cell: (r) => <span className="font-mono">{r.email}</span> },
                    { label: "ผล", cell: (r) => <Badge tone={RESULT[r.result].tone}>{RESULT[r.result].label}</Badge> },
                    { label: "IP", cell: (r) => <span className="font-mono text-xs">{r.ip ?? "-"}</span> },
                ]}
            />
        </>
    );
}
