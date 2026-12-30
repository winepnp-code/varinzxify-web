import Link from "next/link";

import { revokePartnerKey, setPartnerActive } from "@/app/actions/partners";
import { ActionButton } from "@/components/features/admin/controls";
import { AddKeyButton, PartnerForm } from "@/components/features/admin/partner-key";
import { ADMIN_CARD, AdminHeader, DataTable, dt, StatusBadge, thb } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/ui/copy-button";
import { partnerApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { requireMainShop } from "@/lib/feature-guard";

export const metadata = { title: "API เว็บเช่า" };

/** ออกคีย์ให้เว็บเช่าสั่งเติมเกมจากร้านนี้ → API /admin/partners (varinzxify-api/src/modules/partner/README.md) */
export default async function AdminPartners() {
    await requireStaff("settings.manage");
    await requireMainShop();
    const data = await partnerApi.list();
    const card = `${ADMIN_CARD} space-y-3 p-4`;
    return (
        <div className="max-w-5xl space-y-5">
            <AdminHeader title="API เว็บเช่า" subtitle="ให้เว็บเช่าสั่งเติมเกมจากร้านนี้ โดยตัดเงินจากกระเป๋าของสมาชิกที่ผูกไว้" />

            <section aria-labelledby="partner-new" className={card}>
                <h2 id="partner-new" className="text-lg font-semibold">
                    เพิ่มเว็บเช่า
                </h2>
                {data.can_edit ? (
                    <PartnerForm />
                ) : (
                    <p className="text-sm text-muted-foreground">เฉพาะ Super Admin ของร้านหลักออกหรือปิดคีย์ได้</p>
                )}
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">ที่อยู่ API</span>
                    <code className="break-all">{data.api_url}</code>
                    <CopyButton text={data.api_url} label="คัดลอกที่อยู่ API" done="คัดลอกที่อยู่แล้ว" variant="outline" />
                </div>
            </section>

            {!data.partners.length && <p className="text-sm text-muted-foreground">ยังไม่มีเว็บเช่าที่ต่อ API</p>}
            {data.partners.map((p) => (
                <section key={p.id} aria-label={p.name} className={card}>
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold">{p.name}</h2>
                        <Badge tone={p.active ? "mint" : "neutral"}>{p.active ? "เปิดอยู่" : "ปิดอยู่"}</Badge>
                        <Badge tone={p.reseller ? "mint" : "peach"}>{p.reseller ? "ราคาตัวแทน" : "ราคาปลีก"}</Badge>
                    </div>
                    <p className="text-sm">
                        {p.email} · ยอดในกระเป๋า <strong>{thb(p.balance_satang)}</strong>
                    </p>
                    {!p.reseller && (
                        <p className="text-sm text-warning">
                            บัญชีนี้จ่ายราคาปลีก ถ้าต้องการราคาตัวแทน ให้ตั้งเป็นตัวแทนที่{" "}
                            <Link href="/admin/customers" className="underline">
                                รายชื่อสมาชิก
                            </Link>
                        </p>
                    )}
                    <ul className="divide-y divide-border">
                        {p.keys.map((k) => (
                            <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                                <span>
                                    <code>{k.prefix}…</code> · {k.last_used_at ? `ใช้ล่าสุด ${dt(k.last_used_at)}` : "ยังไม่เคยใช้"}
                                </span>
                                {data.can_edit && (
                                    <ActionButton
                                        action={revokePartnerKey.bind(null, k.id)}
                                        label="ปิดคีย์"
                                        confirm="ปิดคีย์นี้? เว็บที่ใช้คีย์นี้จะสั่งซื้อไม่ได้ทันที"
                                        done="ปิดคีย์แล้ว"
                                    />
                                )}
                            </li>
                        ))}
                        {!p.keys.length && <li className="py-2 text-sm text-muted-foreground">ไม่มีคีย์ที่ใช้งานได้</li>}
                    </ul>
                    {data.can_edit && (
                        <div className="flex flex-wrap gap-2">
                            <AddKeyButton id={p.id} />
                            {p.active ? (
                                <ActionButton
                                    action={setPartnerActive.bind(null, p.id, false)}
                                    label="ปิดเว็บนี้"
                                    confirm={`ปิด ${p.name}? ทุกคีย์ของเว็บนี้จะใช้ไม่ได้จนกว่าจะเปิดอีกครั้ง`}
                                    done="ปิดแล้ว"
                                />
                            ) : (
                                <ActionButton action={setPartnerActive.bind(null, p.id, true)} label="เปิดเว็บนี้" done="เปิดแล้ว" />
                            )}
                        </div>
                    )}
                </section>
            ))}

            <section aria-labelledby="partner-orders" className="space-y-3">
                <h2 id="partner-orders" className="text-lg font-semibold">
                    คำสั่งซื้อล่าสุดผ่าน API
                </h2>
                <DataTable
                    rows={data.orders}
                    rowHref={(o) => `/admin/orders/${o.id}`}
                    empty="ยังไม่มีคำสั่งซื้อผ่าน API"
                    columns={[
                        { label: "เลขคำสั่งซื้อ", cell: (o) => o.order_no },
                        { label: "เว็บเช่า", cell: (o) => o.partner },
                        { label: "ยอด", cell: (o) => thb(o.amount_satang) },
                        { label: "สถานะ", cell: (o) => <StatusBadge value={o.status} /> },
                        { label: "เวลา", cell: (o) => dt(o.created_at) },
                    ]}
                />
            </section>
        </div>
    );
}
