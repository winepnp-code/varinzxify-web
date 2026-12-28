import { KeyRound } from "lucide-react";

import { saveFeelFreePay, setFeelFreePayEnabled } from "@/app/actions/admin";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { Badge } from "@/components/ui/badge";
import type { adminApi } from "@/lib/api/endpoints";

import UrlRow from "./url-row";

/**
 * การ์ดคีย์ FeelFreePay + สวิตช์รับค่าสินค้า (หน้า /admin/money · สิทธิ์ payments.manage)
 *   ข้อมูล/บันทึก: API GET/PUT /admin/payments/feelfreepay
 */
export default function FeelFreePayCard({ gateway }: { gateway: Awaited<ReturnType<typeof adminApi.feelFreePay>> }) {
    const ready = gateway.has_token && gateway.has_query_key;
    return (
        <section id="feelfreepay" aria-labelledby="feelfreepay-title" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <header className="flex flex-wrap items-center gap-2">
                <KeyRound className="size-5 text-primary" aria-hidden="true" />
                <h2 id="feelfreepay-title" className="me-auto text-base font-semibold">คีย์ FeelFreePay</h2>
                <Badge tone={ready ? "mint" : "peach"}>{ready ? "ตั้งคีย์แล้ว" : "ยังตั้งคีย์ไม่ครบ"}</Badge>
            </header>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3">
                <div className="min-w-0 flex-1 basis-40">
                    <p className="text-sm font-medium">QR จ่ายค่าสินค้า: {gateway.enabled ? "เปิดอยู่" : "ปิดอยู่"}</p>
                    <p className="text-xs text-muted-foreground">แยกจาก QR เติมเครดิตด้านบน แต่ใช้คีย์ชุดเดียวกัน</p>
                </div>
                <ActionButton
                    action={setFeelFreePayEnabled.bind(null, !gateway.enabled)}
                    label={gateway.enabled ? "ปิดรับผ่าน FeelFreePay" : "เปิดรับผ่าน FeelFreePay"}
                    confirm={gateway.enabled ? "หยุดออก QR FeelFreePay สำหรับออเดอร์ใหม่" : "ใช้งาน FeelFreePay สำหรับออเดอร์พร้อมเพย์ใหม่"}
                    done={gateway.enabled ? "ปิดรับผ่าน FeelFreePay แล้ว" : "เปิดรับผ่าน FeelFreePay แล้ว"}
                    variant="outline"
                />
            </div>
            <UrlRow label="QR Verify URL" url={gateway.verify_url} />
            <UrlRow label="Background URL" url={gateway.callback_url} />
            <details className="rounded-xl border border-border p-3">
                <summary className="cursor-pointer text-sm font-medium">{ready ? "เปลี่ยนคีย์" : "ใส่คีย์"}</summary>
                <div className="mt-3">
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
                </div>
            </details>
        </section>
    );
}
