import AdvisorAsk from "@/components/features/admin/advisor/advisor-ask";
import AdvisorConfigForm from "@/components/features/admin/advisor/advisor-config";
import AdvisorPackages from "@/components/features/admin/advisor/advisor-packages";
import { ADMIN_CARD, AdminHeader } from "@/components/features/admin/ui";
import { advisorApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "AI แนะนำราคาและสต๊อก" };

/**
 * ที่ปรึกษาร้าน (/admin/advisor): ถาม AI → ค่าที่ใช้คิด → รายแพ็กเกจ
 * ตัวเลขทั้งหมดคิดที่ API (modules/advisor) · ไม่มีคีย์ OpenAI ก็ยังดูตัวเลขได้
 */
export default async function AdvisorPage() {
    await requireStaff("reports.financial");
    const data = await advisorApi.overview();
    return (
        <>
            <AdminHeader title="AI แนะนำราคาและสต๊อก" subtitle="คิดจากทุน จำนวนจอ และยอดขายจริงของแอปพรีเมียม" />
            <div className="flex flex-col gap-5">
                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,1fr)]">
                    <AdvisorAsk ai={data.ai} empty={data.rows.length === 0} total={data.rows.length} />
                    <AdvisorConfigForm
                        // ค่าเปลี่ยนหลังบันทึก → ฟอร์มเริ่มจากค่าล่าสุด
                        key={JSON.stringify(data.config)}
                        config={data.config}
                        vatRate={data.vat_rate}
                        canEdit={data.can_configure}
                    />
                </div>
                {data.rows.length ? (
                    <AdvisorPackages rows={data.rows} />
                ) : (
                    <p className={`${ADMIN_CARD} p-6 text-center text-sm text-muted-foreground`}>
                        ยังไม่มีแอปพรีเมียมที่เปิดขาย เพิ่มสินค้าและลงสต๊อกพร้อมกรอกทุนก่อน แล้วตัวเลขจะขึ้นที่นี่
                    </p>
                )}
            </div>
        </>
    );
}
