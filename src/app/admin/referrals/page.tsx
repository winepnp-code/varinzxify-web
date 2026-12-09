import { AdminHeader, DataTable, dt } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "แนะนำเพื่อน" };
type Row = {
    id: string;
    created_at: string;
    rewarded_at: string | null;
    referrer: { customer_code: string } | null;
    referee: { customer_code: string } | null;
};

export default async function AdminReferrals() {
    await requireStaff("promotions.manage");
    const rows = (await adminApi.referrals()) as unknown as Row[];
    return (
        <>
            <AdminHeader
                title="แนะนำเพื่อน"
                subtitle="ผู้แนะนำได้ดาวเมื่อเพื่อนชำระเงินออเดอร์แรกสำเร็จ (ตั้งจำนวนดาวได้ที่กติกาสะสมดาว)"
            />
            <DataTable<Row>
                rows={rows}
                empty="ยังไม่มีการแนะนำเพื่อน"
                columns={[
                    { label: "ผู้แนะนำ", cell: (r) => r.referrer?.customer_code ?? "—" },
                    { label: "เพื่อนที่สมัคร", cell: (r) => r.referee?.customer_code ?? "—" },
                    { label: "สมัครเมื่อ", cell: (r) => dt(r.created_at) },
                    { label: "ได้รางวัล", cell: (r) => (r.rewarded_at ? dt(r.rewarded_at) : "รอเพื่อนซื้อครั้งแรก") },
                ]}
            />
        </>
    );
}
