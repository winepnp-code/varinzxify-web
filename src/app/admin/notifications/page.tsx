import { broadcastForm } from "@/app/actions/admin";
import { ActionForm } from "@/components/features/admin/controls";
import { AdminHeader } from "@/components/features/admin/ui";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "การแจ้งเตือน" };

export default async function AdminNotifications() {
    await requireStaff("notifications.manage");
    return (
        <div className="max-w-4xl">
            <AdminHeader
                title="ส่งการแจ้งเตือน"
                subtitle="แสดงในกระดิ่งแจ้งเตือนของลูกค้า · แจ้งเตือนคำสั่งซื้อ/สลิป/เคลมระบบส่งให้อัตโนมัติอยู่แล้ว"
            />
            <div className="rounded-2xl border border-border bg-card shadow-sm p-6">
                <ActionForm
                    action={broadcastForm}
                    submit="ส่งแจ้งเตือน"
                    done="ส่งแล้ว"
                    fields={[
                        {
                            name: "audience",
                            label: "ผู้รับ",
                            type: "select",
                            options: [
                                { value: "all", label: "สมาชิกทุกคน" },
                                { value: "vip", label: "สมาชิก VIP ที่ยังไม่หมดอายุ" },
                                { value: "customer", label: "ลูกค้ารายเดียว (ใส่รหัสลูกค้า)" },
                            ],
                        },
                        { name: "customer_code", label: "รหัสลูกค้า (เฉพาะส่งรายเดียว)", placeholder: "VZX-0000001" },
                        { name: "title", label: "หัวข้อ", required: true },
                        { name: "body", label: "ข้อความ", type: "textarea" },
                        { name: "link", label: "ลิงก์ภายในเว็บ", placeholder: "/promotions" },
                    ]}
                />
            </div>
        </div>
    );
}
