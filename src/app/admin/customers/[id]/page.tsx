import { ShieldBan } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import {
    adjustBalanceForm,
    adjustStarsForm,
    banCustomerForm,
    setCustomerReseller,
    customerPasswordForm,
    unbanCustomer,
    updateCustomerForm,
} from "@/app/actions/admin";
import { ORDER_STATUS } from "@/components/features/account/order-list";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { AdminHeader, DataTable, dt, StatusBadge, thb } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

const REASON: Record<string, string> = { topup: "เติมเงิน", purchase: "ซื้อสินค้า", refund: "คืนเงิน", adjust: "แอดมินปรับ" };

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const actor = await requireStaff("customers.read");
    const c = await adminApi.customer(id).catch(() => null);
    if (!c) notFound();
    const wallet = await adminApi.customerWallet(id, { pageSize: 20 }).catch(() => null);
    const p = c.profile as {
        customer_code: string;
        display_name: string | null;
        email: string | null;
        phone: string | null;
        stars: number;
        balance_satang: number;
        banned_at: string | null;
        ban_reason: string | null;
        created_at: string;
    };
    const manage = actor.permissions.has("customers.manage");
    const self = actor.userId === id;
    return (
        <div className="max-w-5xl">
            <AdminHeader
                title={p.display_name ?? p.customer_code}
                subtitle={`${p.customer_code} · ${p.email ?? "ไม่มีอีเมล"} · สมัคร ${dt(p.created_at)}`}
            />
            {p.banned_at && (
                <div
                    role="alert"
                    className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm"
                >
                    <ShieldBan className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
                    <div>
                        <p className="font-medium text-destructive">บัญชีนี้ถูกระงับตั้งแต่ {dt(p.banned_at)}</p>
                        <p className="text-muted-foreground">เหตุผล: {p.ban_reason ?? "—"}</p>
                    </div>
                </div>
            )}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="ยอดเงินคงเหลือ" value={thb(p.balance_satang)} strong />
                <Stat label="ยอดซื้อสะสม" value={`${thb(c.spent.total)} · ${c.spent.count} ครั้ง`} />
                <Stat label="ดาวสะสม" value={p.stars.toLocaleString("th-TH")} />
                <Stat
                    label="สมาชิก / บทบาท"
                    value={`${c.membership ? c.membership.plan.name : "Regular"} · ${c.roles.join(", ") || "customer"}`}
                />
            </div>

            {manage && !self && (
                <div className="mb-6 grid gap-4 lg:grid-cols-2">
                    <Card title="แก้ไขข้อมูลสมาชิก">
                        <ActionForm
                            action={updateCustomerForm.bind(null, id)}
                            submit="บันทึกข้อมูล"
                            reset={false}
                            fields={[
                                {
                                    name: "display_name",
                                    label: "ชื่อที่แสดง",
                                    required: true,
                                    defaultValue: p.display_name ?? "",
                                },
                                {
                                    name: "email",
                                    label: "อีเมล (ใช้เข้าสู่ระบบ)",
                                    type: "email",
                                    required: true,
                                    defaultValue: p.email ?? "",
                                },
                                {
                                    name: "phone",
                                    label: "เบอร์โทร",
                                    placeholder: "0812345678",
                                    defaultValue: p.phone ?? "",
                                },
                            ]}
                        />
                    </Card>
                    <div className="flex flex-col gap-4">
                        <Card title="ตั้งรหัสผ่านใหม่">
                            <ActionForm
                                action={customerPasswordForm.bind(null, id)}
                                submit="เปลี่ยนรหัสผ่าน"
                                done="เปลี่ยนรหัสผ่านแล้ว — แจ้งรหัสใหม่ให้ลูกค้าทางช่องทางที่ปลอดภัย"
                                fields={[
                                    {
                                        name: "password",
                                        label: "รหัสผ่านใหม่",
                                        type: "password",
                                        required: true,
                                        hint: "อย่างน้อย 10 ตัว มีทั้งตัวอักษรและตัวเลข",
                                    },
                                ]}
                            />
                        </Card>
                        {/* ตัวแทน: ซื้อแอปพรีเมียมด้วยราคาตัวแทน + โควตาที่ตั้งในแพ็กเกจ (ไม่ได้สิทธิ์หลังบ้าน) */}
                        <Card title="ตัวแทน (ราคาตัวแทน)">
                            <p className="mb-3 text-sm text-muted-foreground">
                                {c.roles.includes("reseller")
                                    ? "บัญชีนี้เป็นตัวแทน: ซื้อแอปพรีเมียมด้วยราคาตัวแทนและโควตาที่ตั้งในแต่ละแพ็กเกจ"
                                    : "ตั้งเป็นตัวแทนเพื่อใช้ราคาตัวแทนของแอปพรีเมียม (ไม่ได้สิทธิ์เข้าหลังบ้าน)"}
                            </p>
                            <ActionButton
                                action={setCustomerReseller.bind(null, id, !c.roles.includes("reseller"))}
                                label={c.roles.includes("reseller") ? "ยกเลิกตัวแทน" : "ตั้งเป็นตัวแทน"}
                                confirm={c.roles.includes("reseller") ? "ยกเลิกสถานะตัวแทน?" : "ตั้งบัญชีนี้เป็นตัวแทน?"}
                                variant="soft"
                                done="บันทึกแล้ว"
                            />
                        </Card>
                        <Card title={p.banned_at ? "ปลดการระงับบัญชี" : "ระงับบัญชี (แบน)"}>
                            {p.banned_at ? (
                                <ActionButton
                                    action={unbanCustomer.bind(null, id)}
                                    label="ปลดระงับ"
                                    confirm="ยืนยันปลดระงับ"
                                    variant="soft"
                                    done="ปลดระงับแล้ว"
                                />
                            ) : (
                                <ActionForm
                                    action={banCustomerForm.bind(null, id)}
                                    submit="ระงับบัญชี"
                                    done="ระงับแล้ว — ลูกค้าจะเข้าสู่ระบบและซื้อสินค้าไม่ได้"
                                    inline
                                    fields={[
                                        {
                                            name: "reason",
                                            label: "เหตุผล",
                                            required: true,
                                            placeholder: "เช่น โกง / ใช้สลิปปลอม",
                                        },
                                    ]}
                                />
                            )}
                        </Card>
                    </div>
                </div>
            )}

            <div className="mb-6 grid gap-4 lg:grid-cols-2">
                {manage && !self && (
                    <Card title="ปรับยอดเงินในกระเป๋า">
                        <ActionForm
                            action={adjustBalanceForm.bind(null, id)}
                            submit="ปรับยอด"
                            fields={[
                                {
                                    name: "direction",
                                    label: "ประเภท",
                                    type: "select",
                                    options: [
                                        { value: "plus", label: "เพิ่มเงิน (+)" },
                                        { value: "minus", label: "หักเงิน (−)" },
                                    ],
                                },
                                { name: "amount", label: "จำนวนเงิน (บาท)", type: "number", required: true },
                                { name: "note", label: "เหตุผล", required: true, placeholder: "ชดเชย / โอนผิด" },
                            ]}
                        />
                    </Card>
                )}
                {actor.permissions.has("rewards.manage") && (
                    <Card title="ปรับดาวสะสม">
                        <ActionForm
                            action={adjustStarsForm.bind(null, id)}
                            submit="ปรับดาว"
                            fields={[
                                { name: "delta", label: "จำนวน (+เพิ่ม / −ลด)", type: "number", required: true },
                                { name: "note", label: "เหตุผล", required: true, placeholder: "ชดเชยปัญหาการใช้งาน" },
                            ]}
                        />
                    </Card>
                )}
            </div>

            {wallet && (
                <>
                    <h2 className="mb-3 text-lg">ประวัติกระเป๋าเงิน</h2>
                    <div className="mb-6">
                        <DataTable
                            rows={wallet.items}
                            columns={[
                                { label: "เวลา", cell: (t) => dt(t.created_at) },
                                { label: "รายการ", cell: (t) => REASON[t.reason] ?? t.reason },
                                {
                                    label: "จำนวน",
                                    cell: (t) => (
                                        <span
                                            className={
                                                t.delta_satang > 0
                                                    ? "font-medium text-success tabular-nums"
                                                    : "font-medium text-destructive tabular-nums"
                                            }
                                        >
                                            {t.delta_satang > 0 ? "+" : ""}
                                            {thb(t.delta_satang)}
                                        </span>
                                    ),
                                },
                                { label: "คงเหลือ", cell: (t) => thb(t.balance_after) },
                                { label: "หมายเหตุ", cell: (t) => t.note ?? "—" },
                            ]}
                            empty="ยังไม่มีรายการ"
                        />
                    </div>
                </>
            )}

            <h2 className="mb-3 text-lg">คำสั่งซื้อล่าสุด</h2>
            <DataTable
                rows={c.orders}
                rowHref={(o) => `/admin/orders/${o.id}`}
                columns={[
                    { label: "เลขที่", cell: (o) => o.order_no },
                    { label: "ยอด", cell: (o) => thb(o.amount_satang) },
                    {
                        label: "สถานะ",
                        cell: (o) => <StatusBadge value={o.status} label={ORDER_STATUS[o.status]?.label} />,
                    },
                    { label: "เวลา", cell: (o) => dt(o.created_at) },
                ]}
                empty="ยังไม่มีคำสั่งซื้อ"
            />
        </div>
    );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 text-lg">{title}</h2>
            {children}
        </section>
    );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
    return (
        <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={strong ? "mt-1 text-xl font-semibold text-primary" : "mt-1 font-medium"}>{value}</p>
        </div>
    );
}
