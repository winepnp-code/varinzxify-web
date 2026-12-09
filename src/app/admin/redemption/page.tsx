import Link from "next/link";

import { setRedemption } from "@/app/actions/admin";
import { ActionButton } from "@/components/features/admin/controls";
import { AdminHeader, DataTable, dt } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ของรางวัล" };
type Row = {
    id: string;
    stars_spent: number;
    created_at: string;
    reward: { name: string };
    customer: { customer_code: string; display_name: string | null };
};

export default async function AdminRedemption() {
    await requireStaff("rewards.manage");
    const rows = (await adminApi.redemptions()) as unknown as Row[];
    return (
        <>
            <AdminHeader
                title="ของรางวัลและการแลก"
                subtitle="คูปอง/ส่วนลดออกให้อัตโนมัติ · ของรางวัลที่ต้องจัดส่งจะรอยืนยันที่นี่ (ยกเลิก = คืนดาว)"
                actions={
                    <Link href="/admin/r/rewards" className="rounded-full border border-border px-4 py-2 text-sm">
                        จัดการรายการของรางวัล
                    </Link>
                }
            />
            <DataTable<Row>
                rows={rows}
                empty="ไม่มีรายการรอดำเนินการ"
                columns={[
                    { label: "ลูกค้า", cell: (r) => r.customer.customer_code },
                    { label: "ของรางวัล", cell: (r) => r.reward.name },
                    { label: "ดาว", cell: (r) => r.stars_spent },
                    { label: "เวลา", cell: (r) => dt(r.created_at) },
                    {
                        label: "",
                        cell: (r) => (
                            <span className="flex gap-2">
                                <ActionButton
                                    action={setRedemption.bind(null, r.id, "fulfilled")}
                                    label="ส่งแล้ว"
                                    variant="default"
                                />
                                <ActionButton
                                    action={setRedemption.bind(null, r.id, "cancelled")}
                                    label="ยกเลิก"
                                    confirm="ยืนยันยกเลิก"
                                />
                            </span>
                        ),
                    },
                ]}
            />
        </>
    );
}
