import PairManager from "@/components/features/admin/pair-manager";
import { AdminHeader } from "@/components/features/admin/ui";
import { pairDealApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ซื้อคู่ถูกกว่า" };

/** จับคู่แอปพรีเมียม 2 แพ็กเกจ + ส่วนลดปลีก/ตัวแทน ← API /admin/pair-deals (varinzxify-api/src/modules/pair-deals) */
export default async function AdminPairDeals() {
    await requireStaff("promotions.manage");
    const { deals, variants } = await pairDealApi.admin();
    return (
        <>
            <AdminHeader title="ซื้อคู่ถูกกว่า" subtitle="เลือก 2 แอป ใส่ส่วนลด ลูกค้าและตัวแทนซื้อพร้อมกันได้ราคาคู่ทันที" />
            <PairManager deals={deals} variants={variants} />
        </>
    );
}
