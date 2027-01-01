import { AdminHeader, DataTable, dt } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { REFERRAL_STATUS } from "@/lib/referral-status";
import { formatTHB } from "@/lib/validators/money";

export const metadata = { title: "แนะนำเพื่อน" };
type Row = Awaited<ReturnType<typeof adminApi.referrals>>[number];

/** รายการชวนเพื่อนทั้งร้าน → GET /admin/referrals (API modules/referrals) · กติกาแก้ที่แท็บข้างๆ /admin/settings/referral */
export default async function AdminReferrals() {
    await requireStaff("promotions.manage");
    const [rows, { referral_offer: offer }] = await Promise.all([adminApi.referrals(), getSettings()]);
    const paid = rows.reduce((sum, r) => sum + Number(r.referrer_reward_satang ?? 0) + Number(r.friend_reward_satang ?? 0), 0);
    return (
        <>
            <AdminHeader
                title="แนะนำเพื่อน"
                subtitle={
                    offer &&
                    `คนชวนได้ ${offer.referrer_baht} บาท เพื่อนได้ ${offer.friend_baht} บาท เมื่อเพื่อนซื้อครบ ${offer.min_spend_baht} บาท · จ่ายเครดิตอัตโนมัติวันละครั้งราว 10:00`
                }
            />
            {rows.length > 0 && (
                <p className="mb-4 text-sm">
                    ล่าสุด {rows.length} รายการ ให้เครดิตไปแล้ว <b>{formatTHB(paid)}</b>
                </p>
            )}
            <DataTable<Row>
                rows={rows}
                empty="ยังไม่มีการแนะนำเพื่อน"
                columns={[
                    { label: "เพื่อนที่สมัคร", cell: (r) => `${r.referee_name} · ${r.referee_code}` },
                    { label: "ผู้แนะนำ", cell: (r) => r.referrer_code },
                    { label: "สมัครเมื่อ", cell: (r) => dt(r.created_at) },
                    {
                        label: "ยอดที่นับได้",
                        cell: (r) => (
                            <span className="tabular-nums">
                                {formatTHB(r.ready_satang)}
                                {r.waiting_satang > 0 && (
                                    <span className="block text-xs text-muted-foreground">รอครบวัน {formatTHB(r.waiting_satang)}</span>
                                )}
                            </span>
                        ),
                    },
                    {
                        label: "สถานะ",
                        cell: (r) => <Badge tone={REFERRAL_STATUS[r.status].tone}>{REFERRAL_STATUS[r.status].label}</Badge>,
                    },
                    { label: "ได้รางวัล", cell: (r) => (r.rewarded_at ? dt(r.rewarded_at) : "—") },
                ]}
            />
        </>
    );
}
