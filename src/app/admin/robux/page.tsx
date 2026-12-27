import Link from "next/link";

import { saveRobuxKeys, setRobuxOpen } from "@/app/actions/robux";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { RobuxPackages } from "@/components/features/admin/robux-packages";
import { ADMIN_CARD, AdminHeader } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { robuxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { getCategories } from "@/lib/data";

export const metadata = { title: "Robux (FluxGate)" };

/** หลังบ้านขาย Robux ผ่าน FluxGate → API /admin/robux (varinzxify-api/src/modules/robux/robux.service.ts) */
export default async function AdminRobuxPage() {
    const actor = await requireStaff("settings.manage");
    const [data, categories] = await Promise.all([robuxApi.admin(), getCategories()]);
    const owner = actor.roles.includes("super_admin");
    const games = categories.filter((c) => c.kind === "game");
    const card = `${ADMIN_CARD} space-y-3 p-4`;
    return (
        <div className="max-w-4xl space-y-5">
            <AdminHeader title="Robux (FluxGate)" subtitle="ส่ง Robux จากบัญชี Roblox ของร้านให้ลูกค้าอัตโนมัติ · ส่งไม่สำเร็จคืนเงินเข้ากระเป๋าเอง"
                actions={<Link href="/admin/game-delivery" className="text-sm text-primary hover:underline">คิวส่งและงานค้างตรวจ →</Link>} />

            <section aria-labelledby="robux-connection" className={card}>
                <div className="flex flex-wrap items-center gap-2">
                    <h2 id="robux-connection" className="text-lg font-semibold">การเชื่อมต่อ</h2>
                    <Badge tone={data.enabled ? "mint" : "neutral"}>{data.enabled ? "เปิดขายอยู่" : "ปิดขายอยู่"}</Badge>
                    <Badge tone={data.configured ? "mint" : "peach"}>{data.configured ? "ตั้งคีย์แล้ว" : "ยังไม่ได้ตั้งคีย์"}</Badge>
                    <Badge tone={data.webhook_configured ? "mint" : "peach"}>{data.webhook_configured ? "ตั้ง Webhook แล้ว" : "ยังไม่ได้ตั้ง Webhook"}</Badge>
                </div>
                {data.connected === false && <p role="alert" className="text-sm text-destructive">ต่อ FluxGate ไม่ได้ ตรวจว่าคีย์ยังใช้ได้ แพ็กเกจยังไม่หมดอายุ และไม่ได้จำกัด IP</p>}
                <div className="flex flex-wrap gap-2">
                    {owner && data.configured && (data.enabled
                        ? <ActionButton action={setRobuxOpen.bind(null, false)} label="ปิดขาย" done="ปิดขายแล้ว" />
                        : <ActionButton action={setRobuxOpen.bind(null, true)} label="เปิดขาย" variant="default" done="เปิดขายแล้ว" />)}
                    <a href="https://fluxgate.online/guide" target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm", variant: "ghost" })}>คู่มือ FluxGate</a>
                </div>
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
                <p className="rounded-xl bg-pastel-peach p-3 text-sm text-warning">
                    FluxGate ใช้คุกกี้ล็อกอินของบัญชีผู้ส่ง ใช้บัญชี Roblox แยกสำหรับร้าน ใส่ Robux เท่าที่จะขาย และไม่ผูกบัตร
                </p>
            </section>

            <section aria-labelledby="robux-packages" className={card}>
                <h2 id="robux-packages" className="text-lg font-semibold">แพ็กเกจและราคา</h2>
                {actor.permissions.has("products.manage")
                    ? <RobuxPackages key={JSON.stringify(data.packages)} packages={data.packages} categoryId={data.category_id}
                        categories={(games.length ? games : categories).map((c) => ({ id: c.id, name: c.name }))} />
                    : <p className="text-sm text-muted-foreground">บัญชีนี้ไม่มีสิทธิ์แก้สินค้า</p>}
            </section>
        </div>
    );
}
