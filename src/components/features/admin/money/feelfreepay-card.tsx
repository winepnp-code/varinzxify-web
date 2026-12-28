import { saveFeelFreePay, setFeelFreePayEnabled } from "@/app/actions/admin";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { Badge } from "@/components/ui/badge";
import type { adminApi } from "@/lib/api/endpoints";

/**
 * การ์ดคีย์ FeelFreePay + สวิตช์รับค่าสินค้า (หน้า /admin/money · สิทธิ์ payments.manage)
 *   ข้อมูล/บันทึก: API GET/PUT /admin/payments/feelfreepay
 */
export default function FeelFreePayCard({ gateway }: { gateway: Awaited<ReturnType<typeof adminApi.feelFreePay>> }) {
    return (
        <section id="feelfreepay" aria-labelledby="feelfreepay-title" className="grid scroll-mt-24 content-start gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="grid content-start gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 id="feelfreepay-title" className="text-lg font-semibold">FeelFreePay · พร้อมเพย์ QR</h2>
                    <Badge tone={gateway.enabled ? "mint" : "neutral"}>
                        {gateway.enabled ? "เปิดรับค่าสินค้า" : "ปิดรับค่าสินค้า"}
                    </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                    สวิตช์นี้ใช้กับคำสั่งซื้อสินค้าเท่านั้น การเติมเครดิตใช้คีย์ชุดเดียวกันและเลือกผู้ให้บริการแยกที่หัวข้อ QR เติมเครดิตด้านบน
                </p>
                <div>
                    <ActionButton
                        action={setFeelFreePayEnabled.bind(null, !gateway.enabled)}
                        label={gateway.enabled ? "ปิดรับผ่าน FeelFreePay" : "เปิดรับผ่าน FeelFreePay"}
                        confirm={gateway.enabled ? "หยุดออก QR FeelFreePay สำหรับออเดอร์ใหม่" : "ใช้งาน FeelFreePay สำหรับออเดอร์พร้อมเพย์ใหม่"}
                        done={gateway.enabled ? "ปิดรับผ่าน FeelFreePay แล้ว" : "เปิดรับผ่าน FeelFreePay แล้ว"}
                        variant={gateway.enabled ? "outline" : "default"}
                    />
                </div>
                <dl className="grid gap-1 text-sm">
                    <dt className="font-medium">QR Verify URL</dt>
                    <dd className="break-all text-muted-foreground">{gateway.verify_url}</dd>
                    <dt className="mt-2 font-medium">Background URL</dt>
                    <dd className="break-all text-muted-foreground">{gateway.callback_url}</dd>
                </dl>
            </div>
            <ActionForm
                formAction={saveFeelFreePay}
                submit="บันทึกคีย์ FeelFreePay"
                fields={[
                    {
                        name: "token", label: "Customer Key (Token) / Merchant Token", type: "password",
                        placeholder: gateway.has_token ? "บันทึกแล้ว · เว้นว่างเพื่อใช้ค่าเดิม" : "Token จากหน้า Profile ของ FeelFreePay",
                    },
                    {
                        name: "query_key", label: "Secret Key สำหรับ Query", type: "password",
                        hint: "ใช้ Secret Key สำหรับตรวจผลธุรกรรม เว้นว่างหากต้องการเก็บค่าเดิม",
                        placeholder: gateway.has_query_key ? "บันทึกแล้ว · เว้นว่างเพื่อใช้ค่าเดิม" : "Secret Key จาก FeelFreePay",
                    },
                ]}
            />
        </section>
    );
}
