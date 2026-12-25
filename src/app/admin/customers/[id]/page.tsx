import { Banknote, ChevronDown, type LucideIcon, Pencil, ShieldBan, ShoppingBag, Star, Wallet } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import {
    adjustStarsForm,
    banCustomerForm,
    customerPasswordForm,
    removeCustomerAvatar,
    unbanCustomer,
    updateCustomerForm,
} from "@/app/actions/admin";
import { Avatar } from "@/components/features/account/avatar";
import { ProfileHistoryList } from "@/components/features/account/profile-history";
import BalanceEditor from "@/components/features/admin/balance-editor";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { DashCard } from "@/components/features/admin/dashboard/cards";
import { RecentOrders } from "@/components/features/admin/dashboard/charts";
import { MemberDeleteButton, MemberRoleForm } from "@/components/features/admin/member-manage";
import { mainRole, memberAccess } from "@/components/features/admin/member-role";
import { dt, thb } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { avatarUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import { GENDER_LABEL } from "@/lib/validators/profile";

const REASON: Record<string, string> = { topup: "เติมเงิน", purchase: "ซื้อสินค้า", refund: "คืนเครดิต", adjust: "แอดมินปรับ" };

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const actor = await requireStaff("customers.read");
    const c = await adminApi.customer(id).catch(() => null);
    if (!c) notFound();
    const [wallet, history] = await Promise.all([
        adminApi.customerWallet(id, { pageSize: 20 }).catch(() => null),
        adminApi.customerHistory(id).catch(() => []),
    ]);
    const p = c.profile as {
        customer_code: string;
        username: string | null;
        display_name: string | null;
        first_name: string | null;
        last_name: string | null;
        birth_date: string | null;
        gender: string | null;
        line_id: string | null;
        facebook_url: string | null;
        avatar_path: string | null;
        email: string | null;
        phone: string | null;
        stars: number;
        balance_satang: number;
        banned_at: string | null;
        ban_reason: string | null;
        created_at: string;
    };
    const manage = actor.permissions.has("customers.manage");
    const manageWallet = manage || actor.permissions.has("wallet.manage");
    const self = actor.userId === id;
    const deleted = Boolean(p.email?.endsWith("@deleted.invalid")); // บัญชีที่ลบแล้ว เปิดดูได้อย่างเดียว
    const access = memberAccess(actor, { id, roles: c.roles });
    const editable = manage && !self && !deleted; // แอดมินแก้บัญชีตัวเองจากหน้านี้ไม่ได้ (กันพลาด)
    const balanceEditable = manageWallet && !self && !deleted;
    const reseller = c.roles.includes("reseller");
    const recentTx = wallet?.items.slice(0, 5) ?? [];

    return (
        <div className="vz-font flex max-w-6xl flex-col gap-4">
            {/* 1) หัว: รูป + ชื่อ + @username + ป้ายสถานะ */}
            <header className="flex flex-wrap items-center gap-4">
                <Avatar
                    src={avatarUrl(p.avatar_path)}
                    name={p.display_name ?? p.customer_code}
                    className="size-14 text-xl"
                />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h1 className="text-2xl font-semibold tracking-tight">{p.display_name ?? p.customer_code}</h1>
                        {p.username ? (
                            <span className="font-medium text-primary">@{p.username}</span>
                        ) : (
                            <span className="text-sm text-muted-foreground">ยังไม่ตั้งชื่อผู้ใช้</span>
                        )}
                        {c.membership && <Badge tone="lavender">{c.membership.plan.name}</Badge>}
                        {reseller && <Badge tone="mint">ตัวแทน</Badge>}
                        {c.roles.some((r) => r !== "customer" && r !== "reseller") && (
                            <Badge tone="peach">
                                {c.roles.filter((r) => r !== "customer" && r !== "reseller").join(", ")}
                            </Badge>
                        )}
                        {p.banned_at && <Badge tone="pink">ถูกระงับ</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {p.customer_code} · {p.email ?? "ไม่มีอีเมล"} · สมัคร {dt(p.created_at)}
                    </p>
                </div>
            </header>

            {p.banned_at && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm"
                >
                    <ShieldBan className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
                    <div>
                        <p className="font-medium text-destructive">บัญชีนี้ถูกระงับตั้งแต่ {dt(p.banned_at)}</p>
                        <p className="text-muted-foreground">เหตุผล: {p.ban_reason ?? "—"}</p>
                    </div>
                </div>
            )}

            {/* 2) ตัวเลขสำคัญ */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat icon={Wallet} label="ยอดเงินคงเหลือ" value={thb(p.balance_satang)} strong />
                <Stat icon={Banknote} label="ยอดซื้อสะสม" value={thb(c.spent.total)} />
                <Stat
                    icon={ShoppingBag}
                    label="คำสั่งซื้อที่ชำระแล้ว"
                    value={`${c.spent.count.toLocaleString("th-TH")} ครั้ง`}
                />
                <Stat icon={Star} label="ดาวสะสม" value={p.stars.toLocaleString("th-TH")} />
            </div>

            {/* 3) ยอดเงิน (สำคัญสุด) | ออเดอร์ล่าสุด */}
            <div id="wallet" className="grid scroll-mt-24 grid-cols-1 gap-3 lg:grid-cols-2">
                <DashCard title="ยอดเงิน" hint={balanceEditable ? "กรอกยอดใหม่ ระบบคำนวณให้เองว่าเพิ่มหรือหัก" : undefined}>
                    {balanceEditable ? (
                        <BalanceEditor key={p.balance_satang} customerId={id} balanceSatang={p.balance_satang} />
                    ) : (
                        <p className="font-display text-2xl font-semibold text-primary">{thb(p.balance_satang)}</p>
                    )}
                    {wallet && (
                        <div className="mt-4 border-t border-border pt-3">
                            <p className="mb-1.5 text-xs font-medium text-muted-foreground">ประวัติกระเป๋าเงินล่าสุด</p>
                            {recentTx.length === 0 ? (
                                <p className="py-2 text-sm text-muted-foreground">ยังไม่มีรายการ</p>
                            ) : (
                                <ul className="flex flex-col">
                                    {recentTx.map((t) => (
                                        <WalletRow key={t.id} t={t} />
                                    ))}
                                </ul>
                            )}
                            {wallet.items.length > recentTx.length && (
                                <details className="mt-1">
                                    <summary className="cursor-pointer text-xs font-medium text-primary">
                                        ดูทั้งหมด ({wallet.items.length} รายการล่าสุด)
                                    </summary>
                                    <ul className="mt-1 flex flex-col">
                                        {wallet.items.slice(recentTx.length).map((t) => (
                                            <WalletRow key={t.id} t={t} />
                                        ))}
                                    </ul>
                                </details>
                            )}
                        </div>
                    )}
                </DashCard>
                <DashCard
                    title="ออเดอร์ล่าสุด"
                    action={
                        p.email
                            ? { href: `/admin/orders?q=${encodeURIComponent(p.email)}`, label: "ดูทั้งหมด →" }
                            : undefined
                    }
                >
                    {c.orders.length === 0 ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">ยังไม่มีคำสั่งซื้อ</p>
                    ) : (
                        <RecentOrders items={c.orders.slice(0, 6)} />
                    )}
                </DashCard>
            </div>

            {/* 4) ข้อมูลส่วนตัว (อ่าน → กดแก้ไข) | จัดการบัญชี */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <DashCard title="ข้อมูลส่วนตัว">
                    <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5 text-sm">
                        {[
                            ["ชื่อผู้ใช้", p.username ? `@${p.username}` : "ยังไม่ได้ตั้ง"],
                            ["ชื่อ-นามสกุล", [p.first_name, p.last_name].filter(Boolean).join(" ") || "—"],
                            ["อีเมล", p.email ?? "—"],
                            ["เบอร์โทร", p.phone ?? "—"],
                            [
                                "วันเกิด",
                                p.birth_date ? new Date(`${p.birth_date}T00:00:00`).toLocaleDateString("th-TH") : "—",
                            ],
                            ["เพศ", p.gender ? (GENDER_LABEL[p.gender] ?? p.gender) : "—"],
                            ["LINE ID", p.line_id ?? "—"],
                            ["Facebook", p.facebook_url ?? "—"],
                        ].map(([k, v]) => (
                            <div key={k} className="contents">
                                <dt className="text-muted-foreground">{k}</dt>
                                <dd className="min-w-0 break-all">{v}</dd>
                            </div>
                        ))}
                    </dl>
                    {editable && (
                        <details className="group mt-4 border-t border-border pt-3">
                            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
                                <Pencil className="size-4" aria-hidden="true" /> แก้ไขข้อมูลสมาชิก
                                <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden="true" />
                            </summary>
                            <div className="mt-3">
                                <ActionForm
                                    action={updateCustomerForm.bind(null, id)}
                                    submit="บันทึกข้อมูล"
                                    reset={false}
                                    fields={[
                                        {
                                            name: "username",
                                            label: "ชื่อผู้ใช้",
                                            defaultValue: p.username ?? "",
                                            placeholder: "เช่น mint_shop",
                                            hint: "ลูกค้าเปลี่ยนเองไม่ได้ — แก้ที่นี่เมื่อจำเป็นเท่านั้น (บันทึกในประวัติ)",
                                        },
                                        {
                                            name: "display_name",
                                            label: "ชื่อที่แสดง",
                                            required: true,
                                            defaultValue: p.display_name ?? "",
                                        },
                                        { name: "first_name", label: "ชื่อจริง", defaultValue: p.first_name ?? "" },
                                        { name: "last_name", label: "นามสกุล", defaultValue: p.last_name ?? "" },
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
                                        {
                                            name: "birth_date",
                                            label: "วันเกิด",
                                            type: "date",
                                            defaultValue: p.birth_date ?? "",
                                        },
                                        {
                                            name: "gender",
                                            label: "เพศ",
                                            type: "select",
                                            defaultValue: p.gender ?? "",
                                            options: [
                                                { value: "", label: "— ไม่ระบุ —" },
                                                ...Object.entries(GENDER_LABEL).map(([value, label]) => ({
                                                    value,
                                                    label,
                                                })),
                                            ],
                                        },
                                        { name: "line_id", label: "LINE ID", defaultValue: p.line_id ?? "" },
                                        {
                                            name: "facebook_url",
                                            label: "Facebook",
                                            placeholder: "https://facebook.com/...",
                                            defaultValue: p.facebook_url ?? "",
                                        },
                                    ]}
                                />
                            </div>
                        </details>
                    )}
                </DashCard>

                {(editable || actor.permissions.has("rewards.manage")) && (
                    <DashCard title="จัดการบัญชี" hint="กดหัวข้อเพื่อเปิดทำรายการ">
                        <div className="flex flex-col divide-y divide-border">
                            {editable && (
                                <ManageRow title="ตั้งรหัสผ่านใหม่" hint="ใช้เมื่อลูกค้าลืมรหัสและติดต่อร้าน">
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
                                                hint: "อย่างน้อย 8 ตัว มีทั้งตัวอักษรและตัวเลข",
                                            },
                                        ]}
                                    />
                                </ManageRow>
                            )}
                            {actor.permissions.has("rewards.manage") && (
                                <ManageRow title="ปรับดาวสะสม" hint={`ตอนนี้ ${p.stars.toLocaleString("th-TH")} ดาว`}>
                                    <ActionForm
                                        action={adjustStarsForm.bind(null, id)}
                                        submit="ปรับดาว"
                                        fields={[
                                            {
                                                name: "delta",
                                                label: "จำนวน (+เพิ่ม / −ลด)",
                                                type: "number",
                                                required: true,
                                            },
                                            {
                                                name: "note",
                                                label: "เหตุผล",
                                                required: true,
                                                placeholder: "ชดเชยปัญหาการใช้งาน",
                                            },
                                        ]}
                                    />
                                </ManageRow>
                            )}
                            {access.role && !deleted && (
                                // ตำแหน่ง: ลูกค้า/ตัวแทน/เลขา/แอดมิน (ตัวเดียวกับแผงจัดการในหน้ารายชื่อ)
                                <ManageRow title="ตำแหน่ง" hint={`ตอนนี้ ${mainRole(c.roles).label}`}>
                                    <MemberRoleForm
                                        key={mainRole(c.roles).value}
                                        customerId={id}
                                        name={p.display_name ?? p.customer_code}
                                        roles={c.roles}
                                        canStaff={access.staff}
                                    />
                                </ManageRow>
                            )}
                            {editable && p.avatar_path && (
                                <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                                    <div className="flex items-center gap-2.5">
                                        <Avatar
                                            src={avatarUrl(p.avatar_path)}
                                            name={p.display_name ?? "?"}
                                            className="size-9"
                                        />
                                        <p className="text-sm font-medium">รูปโปรไฟล์</p>
                                    </div>
                                    <ActionButton
                                        action={removeCustomerAvatar.bind(null, id)}
                                        label="ลบรูป"
                                        confirm="ลบรูปโปรไฟล์ของลูกค้า? (เช่น รูปไม่เหมาะสม)"
                                        variant="soft"
                                        done="ลบรูปแล้ว"
                                    />
                                </div>
                            )}
                            {editable &&
                                (p.banned_at ? (
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                                        <p className="text-sm font-medium text-destructive">บัญชีถูกระงับอยู่</p>
                                        <ActionButton
                                            action={unbanCustomer.bind(null, id)}
                                            label="ปลดระงับ"
                                            confirm="ยืนยันปลดระงับ"
                                            variant="soft"
                                            done="ปลดระงับแล้ว"
                                        />
                                    </div>
                                ) : (
                                    <ManageRow title="ระงับบัญชี (แบน)" hint="ลูกค้าจะเข้าสู่ระบบและซื้อสินค้าไม่ได้" danger>
                                        <ActionForm
                                            action={banCustomerForm.bind(null, id)}
                                            submit="ระงับบัญชี"
                                            done="ระงับแล้ว — ลูกค้าจะเข้าสู่ระบบและซื้อสินค้าไม่ได้"
                                            fields={[
                                                {
                                                    name: "reason",
                                                    label: "เหตุผล",
                                                    required: true,
                                                    placeholder: "เช่น โกง / ใช้สลิปปลอม",
                                                },
                                            ]}
                                        />
                                    </ManageRow>
                                ))}
                            {access.remove && !deleted && (
                                <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-destructive">ลบสมาชิก</p>
                                        <p className="text-xs text-muted-foreground">
                                            ลบข้อมูลส่วนตัวถาวร · คำสั่งซื้อและประวัติเงินยังอยู่
                                        </p>
                                    </div>
                                    <MemberDeleteButton
                                        backToList
                                        member={{
                                            id,
                                            name: p.display_name ?? p.customer_code,
                                            customer_code: p.customer_code,
                                            balance_satang: p.balance_satang,
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </DashCard>
                )}
            </div>

            {/* 5) ประวัติการแก้ไขบัญชี (พับไว้) — ตาราง profile_history */}
            <details className="group rounded-2xl border border-border bg-card shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="text-base font-semibold">ประวัติการแก้ไขบัญชี</span>
                    <ChevronDown
                        className="size-5 text-muted-foreground transition group-open:rotate-180"
                        aria-hidden="true"
                    />
                </summary>
                <div className="border-t border-border p-4">
                    <ProfileHistoryList items={history} showActor />
                </div>
            </details>
        </div>
    );
}

/** แถวในการ์ด "จัดการบัญชี": หัวข้อ + คำอธิบาย → กดแล้วกางฟอร์ม */
function ManageRow({
    title,
    hint,
    danger,
    children,
}: {
    title: string;
    hint?: string;
    danger?: boolean;
    children: ReactNode;
}) {
    return (
        <details className="group py-2.5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">
                    <span className={cn("block text-sm font-medium", danger && "text-destructive")}>{title}</span>
                    {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
                </span>
                <ChevronDown
                    className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180"
                    aria-hidden="true"
                />
            </summary>
            <div className="mt-3">{children}</div>
        </details>
    );
}

/** รายการกระเป๋าเงิน 1 แถว: ประเภท + เวลา | จำนวน (สี + เครื่องหมาย) + คงเหลือ */
function WalletRow({
    t,
}: {
    t: {
        id: string;
        reason: string;
        delta_satang: number;
        balance_after: number;
        note: string | null;
        created_at: string;
    };
}) {
    return (
        <li className="flex items-center gap-3 py-1.5 text-sm">
            <span className="min-w-0 flex-1">
                <span className="block font-medium leading-tight">{REASON[t.reason] ?? t.reason}</span>
                <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                    {dt(t.created_at)}
                    {t.note ? ` · ${t.note}` : ""}
                </span>
            </span>
            <span className="text-right tabular-nums">
                <b className={t.delta_satang > 0 ? "text-success" : "text-destructive"}>
                    {t.delta_satang > 0 ? "+" : ""}
                    {thb(t.delta_satang)}
                </b>
                <span className="block text-[11px] text-muted-foreground">เหลือ {thb(t.balance_after)}</span>
            </span>
        </li>
    );
}

/** ตัวเลขสำคัญ 1 ช่อง (การ์ดเล็กแบบ Dashboard) */
function Stat({
    icon: Icon,
    label,
    value,
    strong,
}: {
    icon: LucideIcon;
    label: string;
    value: string;
    strong?: boolean;
}) {
    return (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-3.5 text-primary" aria-hidden="true" />
                {label}
            </p>
            <p
                className={cn(
                    "mt-1 truncate py-0.5 font-display font-semibold leading-snug tabular-nums",
                    strong ? "text-2xl text-primary" : "text-xl",
                )}
            >
                {value}
            </p>
        </div>
    );
}
