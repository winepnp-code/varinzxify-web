import { saveRobuxKeys } from "@/app/actions/robux";
import { ActionForm } from "@/components/features/admin/controls";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { robuxApi } from "@/lib/api/endpoints";

/**
 * การ์ดคีย์ FluxGate (หน้า /admin/money · สิทธิ์ settings.manage · แก้คีย์ได้เฉพาะ super_admin)
 *   คีย์ชุดเดียวใช้ 2 งาน: QR เติมเครดิต และส่ง Robux (เปิด/ปิดขาย Robux อยู่ที่ /admin/robux)
 *   ข้อมูล: API GET /admin/robux · บันทึก: PUT /admin/robux/connection
 */
export default function FluxgateCard({ data, owner }: { data: Awaited<ReturnType<typeof robuxApi.admin>>; owner: boolean }) {
    return (
        <section id="fluxgate" aria-labelledby="fluxgate-title" className="grid scroll-mt-24 content-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
                <h2 id="fluxgate-title" className="text-lg font-semibold">FluxGate</h2>
                <Badge tone={data.configured ? "mint" : "peach"}>{data.configured ? "ตั้งคีย์แล้ว" : "ยังไม่ได้ตั้งคีย์"}</Badge>
                <Badge tone={data.webhook_configured ? "mint" : "peach"}>{data.webhook_configured ? "ตั้ง Webhook แล้ว" : "ยังไม่ได้ตั้ง Webhook"}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
                ใช้กับ QR เติมเครดิต (บัญชีรับเงินกรุงไทยที่เชื่อมไว้ใน FluxGate) และส่ง Robux ลูกค้าเห็นยอดที่มีเศษสตางค์ และได้เครดิตตามยอดที่โอนจริง
            </p>
            {data.connected === false && <p role="alert" className="text-sm text-destructive">ต่อ FluxGate ไม่ได้ ตรวจว่าคีย์ยังใช้ได้ แพ็กเกจยังไม่หมดอายุ และไม่ได้จำกัด IP</p>}
            {owner && (
                <details className="rounded-xl border border-border p-3" open={!data.configured}>
                    <summary className="cursor-pointer text-sm font-medium">{data.configured ? "เปลี่ยน API Key / Webhook" : "ใส่ API Key"}</summary>
                    <div className="mt-3 space-y-2">
                        <ActionForm formAction={saveRobuxKeys} submit="บันทึกการเชื่อมต่อ" fields={[
                            { name: "api_key", label: "API Key (fg_live_…) เว้นว่าง = ใช้คีย์เดิม", type: "password", required: !data.configured },
                            { name: "webhook_secret", label: "Signing Secret ของ Webhook เว้นว่าง = ใช้ค่าเดิม", type: "password" },
                        ]} />
                        <p className="text-xs text-muted-foreground">ตอนสร้างคีย์ที่ FluxGate ให้เว้น IP Allowlist ว่างไว้ เพราะ IP ของร้านเปลี่ยนตลอด</p>
                        <p className="text-xs break-all text-muted-foreground">Webhook URL ที่ใส่ใน FluxGate: <code>{data.webhook_url}</code></p>
                    </div>
                </details>
            )}
            {!owner && <p className="text-sm text-muted-foreground">เปลี่ยนคีย์ได้เฉพาะเจ้าของร้าน (Super Admin)</p>}
            <a href="https://fluxgate.online/guide" target="_blank" rel="noreferrer" className={`w-fit ${buttonVariants({ size: "sm", variant: "ghost" })}`}>คู่มือ FluxGate</a>
        </section>
    );
}
