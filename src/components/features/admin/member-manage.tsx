"use client";

import { ArrowUpRight, Pencil, Settings2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useId, useRef, useState, useTransition } from "react";

import { deleteCustomer, memberSummary, setCustomerRole } from "@/app/actions/admin";
import { Avatar } from "@/components/features/account/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader } from "@/components/ui/loaders/loader";
import { confirm, Sheet, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import BalanceEditor from "./balance-editor";
import { mainRole, MEMBER_ROLES, type MemberAccess, type MemberRole } from "./member-role";
import { dt, thb } from "./ui";
import { WalletEntry } from "./wallet-entry";

/**
 * จัดการสมาชิกจากหน้ารายชื่อ (/admin/customers) โดยไม่ต้องเปิดหน้าใหม่
 *   MemberManage = ปุ่มในแถว + แผงข้าง (ยอดเงิน · ตำแหน่ง · ประวัติเติมเงิน/คูปอง · ลบ)
 *   MemberRoleForm / MemberDeleteButton ใช้ซ้ำในหน้าสมาชิก (/admin/customers/[id])
 * ยอดเงินใช้ balance-editor.tsx ตัวเดียวกับหน้าสมาชิก → API เดียวกัน ยอดจึงตรงกันทุกหน้า
 */
export interface MemberBrief {
    id: string;
    name: string;
    customer_code: string;
    email: string | null;
    avatar: string | null;
    roles: string[];
    balance_satang: number;
    banned: boolean;
}

/** ชื่อช่องทางเติมเงิน (method จาก API wallet.service.ts topupSummary) */
const TOPUP_METHODS = {
    promptpay: "สแกนจ่าย (PromptPay QR)",
    bank: "โอนธนาคาร แนบสลิป",
    gift: "ทรูมันนี่ (ซองอั่งเปา)",
    truemoney: "ทรูมันนี่ (จ่ายผ่านแอป)",
} as const;

const ICON_BUTTON =
    "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-card transition-colors hover:border-primary/50 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-40 [&_svg]:size-4";

type Summary = Awaited<ReturnType<typeof memberSummary>>;

/** ช่องในแถว: part "balance" = ยอดเงิน + ดินสอ · part "actions" = ปุ่มจัดการ + ลบ */
export function MemberManage({
    member,
    access,
    part,
}: {
    member: MemberBrief;
    access: MemberAccess;
    part: "balance" | "actions";
}) {
    if (part === "balance")
        return (
            <span className="inline-flex items-center gap-2">
                <span className="font-medium tabular-nums text-primary">{thb(member.balance_satang)}</span>
                {access.balance && (
                    <MemberSheet member={member} access={access}>
                        <button type="button" className={ICON_BUTTON} aria-label={`แก้ไขยอดเงิน ${member.name}`}>
                            <Pencil aria-hidden="true" />
                        </button>
                    </MemberSheet>
                )}
            </span>
        );
    return (
        <span className="flex items-center gap-2 md:justify-end">
            <MemberSheet member={member} access={access}>
                <button
                    type="button"
                    className={buttonVariants({ size: "sm", variant: "outline" })}
                    aria-label={`จัดการ ${member.name}`}
                >
                    <Settings2 aria-hidden="true" />
                    จัดการ
                </button>
            </MemberSheet>
            {access.remove && <MemberDeleteButton member={member} icon />}
        </span>
    );
}

function MemberSheet({
    member,
    access,
    children,
}: {
    member: MemberBrief;
    access: MemberAccess;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [summary, setSummary] = useState<Summary | null>(null);
    const request = useRef(0); // กันคำตอบเก่ามาทับ เมื่อปิด/โหลดใหม่ระหว่างรอ

    // โหลดข้อมูลล่าสุดของสมาชิกทุกครั้งที่เปิดแผง → API GET /admin/customers/:id และ /topups
    async function load() {
        const id = ++request.current;
        let result: Summary;
        try {
            result = await memberSummary(member.id);
        } catch {
            result = { ok: false, code: "offline", message: "โหลดข้อมูลสมาชิกไม่ได้ กรุณาลองอีกครั้ง" };
        }
        if (request.current === id) setSummary(result);
    }

    const role = mainRole(summary?.ok ? summary.data.roles : member.roles);

    return (
        <Sheet
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                setSummary(null);
                if (next) void load();
                else request.current++;
            }}
            trigger={children}
            className="vz-font w-[min(100vw,30rem)]"
            title={
                <span className="flex items-center gap-3">
                    <Avatar src={member.avatar} name={member.name.replace(/^@/, "")} className="size-11 text-lg" />
                    <span className="min-w-0">
                        <span className="block truncate leading-snug">{member.name}</span>
                        <span className="flex flex-wrap gap-1.5 pt-0.5">
                            <Badge tone={role.tone}>{role.label}</Badge>
                            {member.banned && <Badge tone="pink">ถูกระงับ</Badge>}
                        </span>
                    </span>
                </span>
            }
            description={<span className="wrap-anywhere">{`${member.customer_code} · ${member.email ?? "ไม่มีอีเมล"}`}</span>}
            footer={
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                        href={`/admin/customers/${member.id}`}
                        prefetch={false}
                        className={buttonVariants({ size: "sm", variant: "outline" })}
                    >
                        ดูข้อมูลทั้งหมด
                        <ArrowUpRight aria-hidden="true" />
                    </Link>
                    {access.remove && summary?.ok && (
                        <MemberDeleteButton
                            member={{ ...member, balance_satang: summary.data.balance_satang }}
                            onDeleted={() => setOpen(false)}
                        />
                    )}
                </div>
            }
        >
            {!summary ? (
                <div className="grid min-h-48 place-items-center">
                    <Loader size="sm" label="กำลังโหลดข้อมูลสมาชิก" />
                </div>
            ) : !summary.ok ? (
                <p role="alert" className="py-8 text-center text-sm">
                    {summary.message}{" "}
                    <button type="button" className="text-primary underline" onClick={() => void load()}>
                        ลองอีกครั้ง
                    </button>
                </p>
            ) : (
                <div className="flex flex-col gap-5 pb-4">
                    <Section title="ยอดเงิน">
                        <div className="rounded-2xl border border-border bg-card p-4">
                            {access.balance ? (
                                <BalanceEditor
                                    key={summary.data.balance_satang}
                                    customerId={member.id}
                                    balanceSatang={summary.data.balance_satang}
                                    onSettled={() => void load()}
                                />
                            ) : (
                                <p className="font-display text-2xl font-semibold tabular-nums text-primary">
                                    {thb(summary.data.balance_satang)}
                                </p>
                            )}
                        </div>
                        <dl className="mt-2 grid grid-cols-2 gap-2">
                            <Stat
                                label="เติมเงินทั้งหมด"
                                value={summary.data.topups ? thb(summary.data.topups.total_satang) : "โหลดไม่ได้"}
                            />
                            <Stat label="ยอดซื้อสะสม" value={thb(summary.data.spent_satang)} />
                        </dl>
                    </Section>

                    {access.role && (
                        <Section title="ตำแหน่ง">
                            <MemberRoleForm
                                key={role.value}
                                customerId={member.id}
                                name={member.name}
                                roles={summary.data.roles}
                                canStaff={access.staff}
                                onSaved={() => void load()}
                            />
                        </Section>
                    )}

                    <Section title="ทีมงานเพิ่ม/หักเงินล่าสุด">
                        {summary.data.adjustments?.length ? (
                            <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
                                {summary.data.adjustments.map((t) => (
                                    <WalletEntry key={t.id} t={t} className="px-4" />
                                ))}
                            </ul>
                        ) : (
                            <Rows rows={summary.data.adjustments && []} empty="ยังไม่เคยมีการปรับยอดเงิน" />
                        )}
                    </Section>
                    <Section title="เติมเงินล่าสุด">
                        <Rows
                            empty="ยังไม่เคยเติมเงิน"
                            rows={
                                summary.data.topups?.recent.map((t) => ({
                                    id: t.id,
                                    main: `+${thb(t.delta_satang)}`,
                                    note: t.method ? TOPUP_METHODS[t.method] : "ไม่ทราบช่องทาง",
                                    sub: dt(t.created_at),
                                })) ?? null
                            }
                        />
                    </Section>
                    <Section title="ใช้คูปองล่าสุด">
                        <Rows
                            empty="ยังไม่เคยใช้คูปอง"
                            rows={
                                summary.data.coupons?.map((u) => ({
                                    id: u.id,
                                    main: `${u.coupon?.code ?? "คูปองที่ลบแล้ว"} · ลด ${thb(u.discount_satang)}`,
                                    sub: dt(u.used_at),
                                })) ?? null
                            }
                        />
                    </Section>
                </div>
            )}
        </Sheet>
    );
}

/** เลือกตำแหน่ง + ปุ่มบันทึก → server action setCustomerRole → API PUT /admin/customers/:id/role */
export function MemberRoleForm({
    customerId,
    name,
    roles,
    canStaff,
    onSaved,
}: {
    customerId: string;
    name: string;
    roles: string[];
    canStaff: boolean;
    onSaved?: () => void;
}) {
    const router = useRouter();
    const uid = useId();
    const current = mainRole(roles);
    const [role, setRole] = useState(current.value);
    const [pending, start] = useTransition();
    const picked = MEMBER_ROLES.find((r) => r.value === role);

    async function save() {
        if (!picked || role === current.value || pending) return;
        const staff = role === "admin" || role === "secretary";
        const ok = await confirm({
            title: `เปลี่ยนตำแหน่ง ${name}?`,
            description: `${current.label} → ${picked.label} · ${picked.hint}`,
            confirmText: "เปลี่ยนตำแหน่ง",
            cancelText: "ยกเลิก",
            danger: staff,
        });
        if (!ok) return;
        start(async () => {
            if (!toast.result(await setCustomerRole(customerId, role as MemberRole), "เปลี่ยนตำแหน่งแล้ว")) return;
            onSaved?.();
            router.refresh();
        });
    }

    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={uid} className="sr-only">
                ตำแหน่ง
            </Label>
            <div className="flex items-center gap-2">
                <select
                    id={uid}
                    value={role}
                    disabled={pending}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-full border border-input bg-card px-4 text-sm shadow-sm"
                >
                    {MEMBER_ROLES.map((r) => (
                        <option
                            key={r.value}
                            value={r.value}
                            disabled={!canStaff && (r.value === "admin" || r.value === "secretary")}
                        >
                            {r.label}
                        </option>
                    ))}
                </select>
                <Button
                    type="button"
                    size="sm"
                    loading={pending}
                    disabled={role === current.value}
                    onClick={() => void save()}
                >
                    บันทึกตำแหน่ง
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">
                {picked?.hint}
                {!canStaff && " · ตั้งเลขา/แอดมินได้เฉพาะ Super Admin"}
            </p>
        </div>
    );
}

/** ปุ่มลบสมาชิก (ถามยืนยันก่อนเสมอ) → server action deleteCustomer → API DELETE /admin/customers/:id */
export function MemberDeleteButton({
    member,
    icon,
    backToList,
    onDeleted,
}: {
    member: Pick<MemberBrief, "id" | "name" | "customer_code" | "balance_satang">;
    /** แสดงเป็นไอคอนถังขยะ (ในแถวตาราง) */
    icon?: boolean;
    /** ลบเสร็จแล้วกลับหน้ารายชื่อ (ใช้ในหน้าสมาชิก) */
    backToList?: boolean;
    onDeleted?: () => void;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();

    async function remove() {
        if (member.balance_satang > 0)
            return void toast.warning(
                `${member.name} ยังมีเงิน ${thb(member.balance_satang)} · ปรับยอดเงินเป็น 0 ก่อนลบ`,
            );
        const ok = await confirm({
            title: `ลบสมาชิก ${member.name}?`,
            description: `${member.customer_code} · ชื่อ อีเมล เบอร์ และรูปจะถูกลบถาวร สมาชิกเข้าสู่ระบบไม่ได้อีก และกู้คืนไม่ได้ · คำสั่งซื้อและประวัติเงินยังเก็บไว้ในบัญชีร้าน`,
            confirmText: "ลบสมาชิก",
            cancelText: "ยกเลิก",
            danger: true,
        });
        if (!ok) return;
        start(async () => {
            if (!toast.result(await deleteCustomer(member.id), "ลบสมาชิกแล้ว")) return;
            onDeleted?.();
            if (backToList) router.push("/admin/customers");
            else router.refresh();
        });
    }

    const danger = "border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive";
    return icon ? (
        <button
            type="button"
            className={cn(ICON_BUTTON, danger, "hover:border-destructive")}
            aria-label={`ลบสมาชิก ${member.name}`}
            disabled={pending}
            onClick={() => void remove()}
        >
            <Trash2 aria-hidden="true" />
        </button>
    ) : (
        <Button
            type="button"
            size="sm"
            variant="outline"
            className={danger}
            loading={pending}
            onClick={() => void remove()}
        >
            <Trash2 aria-hidden="true" />
            ลบสมาชิก
        </Button>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h3 className="mb-2 text-sm font-medium text-muted-foreground">{title}</h3>
            {children}
        </section>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-2xl border border-border bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-display text-lg font-semibold tabular-nums">{value}</dd>
        </div>
    );
}

/** รายการสั้น ๆ · rows null = โหลดไม่ได้ (บอกตรง ๆ ไม่แสดงว่าไม่มี) */
function Rows({ rows, empty }: { rows: { id: string; main: string; note?: string; sub: string }[] | null; empty: string }) {
    if (!rows?.length)
        return (
            <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                {rows ? empty : "โหลดส่วนนี้ไม่ได้ ลองเปิดใหม่อีกครั้ง"}
            </p>
        );
    return (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {rows.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span className="min-w-0 font-medium tabular-nums wrap-anywhere">
                        {r.main}
                        {r.note && <span className="block text-xs font-normal text-muted-foreground">{r.note}</span>}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">{r.sub}</span>
                </li>
            ))}
        </ul>
    );
}
