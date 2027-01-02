"use client";

import {
    AlertTriangle,
    Ban,
    BoxesIcon,
    CalendarClock,
    CheckCheck,
    Hand,
    HandCoins,
    PackageCheck,
    LifeBuoy,
    Pause,
    RefreshCw,
    Send,
    Shuffle,
    X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";

import {
    bulkPremiumUnits,
    fulfilPremiumItem,
    loadPremiumUnits,
    pausePremiumSet,
    refundPremiumItem,
    rejectPremiumClaim,
    replacePremiumClaim,
    resolvePremiumShortSale,
    retryPremiumOutbox,
} from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirm, Modal, Sheet, toast } from "@/components/ui/overlay";

/** ข้อมูลงานค้าง ← API GET /admin/premium/worklist (premium.service.ts worklist) */
export interface WorkData {
    problems: {
        id: string;
        /** ชนิดงานคิว: order_paid · telegram · provider_allocate · unit_expiring */
        kind?: string;
        order_id: string | null;
        order_no: string;
        status: string;
        attempts: number;
        error: string | null;
        next_at: string | null;
    }[];
    claims: {
        id: string;
        reason: string;
        created_at: string;
        order_id: string;
        order_no: string;
        email: string;
        product_name: string;
        variant_name: string;
        variant_id: string | null;
        old_slot: number | null;
    }[];
    /** ระยะ 3: จ่ายแล้วแต่ยังส่งไม่ได้ (ของไม่พอหลังเงินเข้า / รอผู้ให้บริการ) */
    waiting?: {
        item_id: string;
        order_id: string;
        order_no: string;
        paid_at: string | null;
        payment_method: string;
        reason: "paid_no_stock" | "provider_pending";
        name: string;
        variant_id: string;
        quantity: number;
        can_refund: boolean;
        error: string | null;
    }[];
    /** ขายบัญชีที่วันเหลือไม่ครบแพ็กเกจ รอเจ้าของจัดการ · urgent = บัญชีหมดอายุแล้ว */
    short?: {
        id: string;
        order_id: string | null;
        order_no: string;
        name: string;
        variant_id: string;
        form_no: number;
        slot: number | null;
        ref: string;
        sold_days: number | null;
        account_ends_at: string;
        need_until: string;
        days_left: number;
        urgent: boolean;
    }[];
    review_units: { id: string; slot: number | null; set_id: string; variant_id: string; name: string }[];
    low_stock: { variant_id: string; product_id: string; name: string; available: number; threshold: number }[];
    expiring: {
        set_id: string;
        form_no: number;
        expires_at: string;
        variant_id: string;
        name: string;
        available: number;
        sold: number;
    }[];
}

const fmt = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" }) +
    " น.";
/** อายุงาน เช่น "เพิ่งแจ้ง" "รอ 3 ชม." "รอ 2 วัน" */
const age = (iso: string) => {
    const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);
    return h < 1 ? "เพิ่งแจ้ง" : h < 24 ? `รอ ${h} ชม.` : `รอ ${Math.floor(h / 24)} วัน`;
};
const slotText = (s: number | null) => (s ? `จอ ${s}` : "ไม่มีหมายเลขจอ");
/** ชื่องานคิวที่อ่านง่าย */
const JOB: Record<string, string> = {
    order_paid: "อีเมล/แจ้งเตือนออเดอร์",
    telegram: "แจ้งร้านทาง Telegram",
    discord: "แจ้งร้านทาง Discord",
    provider_allocate: "ขอสิทธิ์จากผู้ให้บริการ",
    unit_expiring: "อีเมลแจ้งใกล้หมดอายุ",
};

/**
 * หน้ารวมงานค้างของแอปพรีเมียม (แท็บแรกของ /admin/premium) — จัดการเสร็จแล้วหายจากรายการเอง
 *   1) รายการส่งมีปัญหา → «ส่งแจ้งเตือนใหม่» (อ้างออเดอร์เดิม ไม่หักเงิน/ไม่ตัดสต๊อกซ้ำ)
 *   2) เคลมรอตรวจ → «ส่งชิ้นใหม่ (อัตโนมัติ)» / «เลือกจอเอง» / «ไม่อนุมัติ» + จอเดิมรอตรวจ
 *   3) สต๊อกใกล้หมด → «เติมสต๊อก» · 4) ชุดใกล้หมดอายุ → «ดูชุด» / «พักขายทั้งชุด»
 */
export default function PremiumWorklist({ data }: { data: WorkData }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    // เลือกจอเองสำหรับเคลม: รายการจอว่างของแพ็กเกจ
    const [pick, setPick] = useState<{
        claim: WorkData["claims"][number];
        units: { id: string; slot: number | null; form_no: number; expires_at: string | null }[];
    } | null>(null);
    const [reject, setReject] = useState<{ id: string; note: string } | null>(null);

    const done = (ok: boolean) => ok && router.refresh();

    function replace(claimId: string, unitId?: string) {
        start(async () => {
            const res = await replacePremiumClaim(claimId, { unit_id: unitId ?? null });
            if (!res.ok) return void toast.error(res.message);
            toast.success(`ส่งชิ้นใหม่ให้ลูกค้าแล้ว (${slotText(res.data.slot)})`, {
                description: 'ลูกค้าได้แจ้งเตือน · จอเดิมย้ายไป "จอเดิมรอตรวจ"',
            });
            setPick(null);
            done(true);
        });
    }

    function openPick(c: WorkData["claims"][number]) {
        if (!c.variant_id) return;
        start(async () => {
            const res = await loadPremiumUnits({ variant: c.variant_id!, status: "available" });
            if (!res.ok) return void toast.error(res.message);
            const sets = res.data.sets as unknown as {
                form_no: number;
                expires_at: string | null;
                units: { id: string; slot: number | null }[];
            }[];
            setPick({
                claim: c,
                units: sets.flatMap((s) =>
                    s.units.map((u) => ({ ...u, form_no: s.form_no, expires_at: s.expires_at })),
                ),
            });
        });
    }

    function sendReject() {
        if (!reject) return;
        start(async () => {
            const res = await rejectPremiumClaim(reject.id, reject.note);
            toast.result(res, "แจ้งผลให้ลูกค้าแล้ว");
            if (res.ok) {
                setReject(null);
                done(true);
            }
        });
    }

    function retry(id: string) {
        start(async () => {
            const res = await retryPremiumOutbox(id);
            if (!res.ok) return void toast.error(res.message);
            if (res.data.status === "done") toast.success("ส่งแจ้งเตือนสำเร็จ");
            else toast.warning("ยังส่งไม่สำเร็จ ระบบจะลองใหม่อัตโนมัติ");
            done(true);
        });
    }

    /** ส่งรายการที่รอของ/รอผู้ให้บริการตอนนี้ → API POST /admin/premium/items/:id/fulfil */
    function fulfil(itemId: string) {
        start(async () => {
            const res = await fulfilPremiumItem(itemId);
            toast.result(res, "ส่งให้ลูกค้าแล้ว");
            done(res.ok);
        });
    }

    /** คืนเป็นยอดเงินในเว็บ → API POST /admin/premium/items/:id/refund */
    async function refund(w: NonNullable<WorkData["waiting"]>[number]) {
        if (
            !(await confirm({
                title: `คืนเงิน ${w.order_no}?`,
                description: `${w.name} ×${w.quantity} · คืนเข้ายอดเงินในเว็บของลูกค้า และแจ้งเตือนลูกค้า`,
                confirmText: "คืนเงิน",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await refundPremiumItem(w.item_id);
            if (!res.ok) return void toast.error(res.message);
            toast.success(`คืนเงิน ฿${(res.data.refunded_satang / 100).toLocaleString("th-TH")} แล้ว`);
            done(true);
        });
    }

    /** จัดการบัญชีให้ลูกค้าแล้ว → API POST /admin/premium/short-sales/:id/done */
    function shortDone(id: string) {
        start(async () => {
            const res = await resolvePremiumShortSale(id);
            toast.result(res, "บันทึกว่าจัดการแล้ว");
            done(res.ok);
        });
    }

    async function reviewUnit(id: string, action: "reviewed" | "void") {
        if (action === "void" && !(await confirm({ title: "ยกเลิกจอนี้?", description: "จอนี้จะไม่ถูกขายอีก", danger: true })))
            return;
        start(async () => {
            const res = await bulkPremiumUnits({ ids: [id], action });
            toast.result(res, action === "reviewed" ? "คืนจอเข้าสต๊อกแล้ว (พร้อมขาย)" : "ยกเลิกจอแล้ว");
            done(res.ok);
        });
    }

    async function pauseSet(setId: string, formNo: number) {
        if (
            !(await confirm({
                title: `พักขายฟอร์มที่ ${formNo}?`,
                description: "จอที่ยังว่างในชุดนี้จะไม่ถูกขายจนกว่าจะเปิดขายอีกครั้ง",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await pausePremiumSet(setId, true);
            toast.result(res, "พักขายทั้งชุดแล้ว");
            done(res.ok);
        });
    }

    const waiting = data.waiting ?? [];
    const short = data.short ?? [];
    const total =
        waiting.length +
        short.length +
        data.problems.length +
        data.claims.length +
        data.review_units.length +
        data.low_stock.length +
        data.expiring.length;

    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
                {total ? `งานค้างทั้งหมด ${total} รายการ · จัดการเสร็จแล้วหายจากรายการเอง` : "ไม่มีงานค้าง เสร็จหมดแล้ว"}
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
                {waiting.length > 0 && (
                    <WorkCard
                        icon={<HandCoins aria-hidden="true" />}
                        title="จ่ายแล้ว · รอส่ง"
                        hint="เงินเข้าแล้ว (QR/บัตร) แต่ของหมดระหว่างจ่าย หรือรอผู้ให้บริการออกสิทธิ์ · เติมสต๊อกแล้วระบบส่งให้เอง"
                        count={waiting.length}
                        tone="danger"
                        className="lg:col-span-2"
                    >
                        {waiting.map((w) => (
                            <li key={w.item_id} className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3 text-sm">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link href={`/admin/orders/${w.order_id}`} className="font-medium hover:underline">
                                        {w.order_no}
                                    </Link>
                                    <span>
                                        {w.name} ×{w.quantity}
                                    </span>
                                    <Badge tone={w.reason === "paid_no_stock" ? "peach" : "lavender"}>
                                        {w.reason === "paid_no_stock" ? "ของไม่พอ" : "รอผู้ให้บริการ"}
                                    </Badge>
                                    {w.paid_at && (
                                        <span className="ms-auto text-xs text-muted-foreground" suppressHydrationWarning>
                                            จ่ายเมื่อ {fmt(w.paid_at)}
                                        </span>
                                    )}
                                </div>
                                {w.error && <span className="truncate text-xs text-muted-foreground">{w.error}</span>}
                                <div className="flex flex-wrap gap-2">
                                    <Button size="sm" disabled={pending} onClick={() => fulfil(w.item_id)}>
                                        <PackageCheck aria-hidden="true" /> ส่งตอนนี้
                                    </Button>
                                    {w.reason === "paid_no_stock" && (
                                        <Link
                                            href={`/admin/premium?tab=stock&variant=${w.variant_id}`}
                                            className="inline-flex items-center rounded-full px-3 text-sm text-primary hover:bg-primary/10"
                                        >
                                            เติมสต๊อก →
                                        </Link>
                                    )}
                                    {w.can_refund && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-destructive"
                                            disabled={pending}
                                            onClick={() => void refund(w)}
                                        >
                                            <HandCoins aria-hidden="true" /> คืนเป็นยอดเงิน
                                        </Button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </WorkCard>
                )}
                {short.length > 0 && (
                    <WorkCard
                        icon={<CalendarClock aria-hidden="true" />}
                        title="ขายแล้ว · วันของบัญชีไม่ครบ"
                        hint="ลูกค้าเห็นวันใช้งานเต็มตามที่ซื้อ · ต่ออายุบัญชีแล้วแก้วันหมดอายุในสต๊อก รายการจะหายเอง หรือกดจัดการแล้ว"
                        count={short.length}
                        tone="danger"
                        className="lg:col-span-2"
                    >
                        {short.map((s) => (
                            <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-3 text-sm">
                                {s.order_id && (
                                    <Link href={`/admin/orders/${s.order_id}`} className="font-medium hover:underline">
                                        {s.order_no}
                                    </Link>
                                )}
                                <span>{s.name}</span>
                                <Badge tone={s.urgent ? "pink" : "peach"}>
                                    {s.urgent ? "ด่วน: บัญชีหมดอายุแล้ว" : `บัญชีเหลือ ${s.days_left} วัน`}
                                </Badge>
                                <span className="w-full text-xs text-muted-foreground">
                                    ฟอร์มที่ {s.form_no} · {slotText(s.slot)} · รหัส {s.ref}
                                    {s.sold_days ? ` · ขาย ${s.sold_days} วัน` : ""}
                                </span>
                                <span className="w-full text-xs text-muted-foreground">
                                    บัญชีหมด {fmt(s.account_ends_at)} · ลูกค้าต้องใช้ได้ถึง {fmt(s.need_until)}
                                </span>
                                <span className="flex flex-wrap gap-2">
                                    <Button size="sm" disabled={pending} onClick={() => shortDone(s.id)}>
                                        <CheckCheck aria-hidden="true" /> จัดการแล้ว
                                    </Button>
                                    <Link
                                        href={`/admin/premium?tab=units&variant=${s.variant_id}`}
                                        className="inline-flex items-center rounded-full px-3 text-sm text-primary hover:bg-primary/10"
                                    >
                                        ดูสต๊อก →
                                    </Link>
                                </span>
                            </li>
                        ))}
                    </WorkCard>
                )}
                <WorkCard
                    icon={<LifeBuoy aria-hidden="true" />}
                    title="เคลมรอตรวจ"
                    hint="ลูกค้าแจ้งว่าใช้งานไม่ได้ · เปลี่ยนเฉพาะจอนั้น ระบบเก็บประวัติจอเดิม/จอใหม่"
                    count={data.claims.length + data.review_units.length}
                    tone="danger"
                    className="lg:col-span-2"
                >
                    {data.claims.map((c) => (
                        <li key={c.id} className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                <Link href={`/admin/orders/${c.order_id}`} className="font-medium hover:underline">
                                    {c.order_no}
                                </Link>
                                <span>
                                    {c.product_name} · {c.variant_name}
                                </span>
                                <Badge tone="peach">{slotText(c.old_slot)}</Badge>
                                <span className="ms-auto text-xs text-muted-foreground" suppressHydrationWarning>
                                    {age(c.created_at)}
                                </span>
                            </div>
                            <p className="text-sm">
                                <span className="text-muted-foreground">อาการ:</span> {c.reason}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" disabled={pending} onClick={() => replace(c.id)}>
                                    <Shuffle aria-hidden="true" /> ส่งชิ้นใหม่ (อัตโนมัติ)
                                </Button>
                                <Button size="sm" variant="soft" disabled={pending} onClick={() => openPick(c)}>
                                    <Hand aria-hidden="true" /> เลือกจอเอง
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={pending}
                                    onClick={() => setReject({ id: c.id, note: "" })}
                                >
                                    <X aria-hidden="true" /> ไม่อนุมัติ
                                </Button>
                            </div>
                        </li>
                    ))}
                    {data.review_units.map((u) => (
                        <li
                            key={u.id}
                            className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border p-3 text-sm"
                        >
                            <Badge tone="neutral">จอเดิมรอตรวจ</Badge>
                            <span>
                                {u.name} · {slotText(u.slot)}
                            </span>
                            <span className="text-xs text-muted-foreground">เปลี่ยนให้ลูกค้าแล้ว ตรวจว่าจะขายต่อหรือยกเลิก</span>
                            <span className="ms-auto flex gap-2">
                                <Button
                                    size="sm"
                                    variant="soft"
                                    disabled={pending}
                                    onClick={() => void reviewUnit(u.id, "reviewed")}
                                >
                                    <CheckCheck aria-hidden="true" /> ตรวจแล้ว ขายต่อได้
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive"
                                    disabled={pending}
                                    onClick={() => void reviewUnit(u.id, "void")}
                                >
                                    <Ban aria-hidden="true" /> ยกเลิกจอ
                                </Button>
                            </span>
                        </li>
                    ))}
                </WorkCard>

                <WorkCard
                    icon={<AlertTriangle aria-hidden="true" />}
                    title="รายการส่งมีปัญหา"
                    hint="งานเบื้องหลังส่งไม่สำเร็จ (อีเมล · Telegram · ผู้ให้บริการ) · ไม่กระทบเงินหรือสต๊อก"
                    count={data.problems.length}
                    tone="warning"
                >
                    {data.problems.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-3 text-sm">
                            {p.order_id ? (
                                <Link href={`/admin/orders/${p.order_id}`} className="font-medium hover:underline">
                                    {p.order_no || "ออเดอร์"}
                                </Link>
                            ) : null}
                            <span className="text-muted-foreground">{JOB[p.kind ?? "order_paid"] ?? p.kind}</span>
                            <Badge tone={p.status === "failed" ? "peach" : "neutral"}>
                                {p.status === "failed" ? "ส่งไม่สำเร็จ" : `กำลังลองใหม่ (ครั้งที่ ${p.attempts})`}
                            </Badge>
                            {p.error && (
                                <span className="w-full truncate text-xs text-muted-foreground">{p.error}</span>
                            )}
                            <Button
                                size="sm"
                                variant="soft"
                                className="ms-auto"
                                disabled={pending}
                                onClick={() => retry(p.id)}
                            >
                                <RefreshCw aria-hidden="true" /> ลองส่งใหม่
                            </Button>
                        </li>
                    ))}
                </WorkCard>

                <WorkCard
                    icon={<BoxesIcon aria-hidden="true" />}
                    title="สต๊อกใกล้หมด"
                    hint="จอว่างเหลือไม่เกินเกณฑ์ที่ตั้งไว้ · ระบบแจ้งเตือนทีมสต๊อกอัตโนมัติ"
                    count={data.low_stock.length}
                    tone="warning"
                >
                    {data.low_stock.map((v) => (
                        <li
                            key={v.variant_id}
                            className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-3 text-sm"
                        >
                            <span className="font-medium">{v.name}</span>
                            <Badge tone={v.available ? "peach" : "pink"}>
                                {v.available ? `พร้อมขาย ${v.available} จอ` : "หมด"}
                            </Badge>
                            <span className="text-xs text-muted-foreground">เกณฑ์ ≤ {v.threshold}</span>
                            <Link
                                href={`/admin/premium?tab=stock&variant=${v.variant_id}`}
                                className="ms-auto inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm text-primary-foreground"
                            >
                                เติมสต๊อก
                            </Link>
                        </li>
                    ))}
                </WorkCard>

                <WorkCard
                    icon={<CalendarClock aria-hidden="true" />}
                    title="ชุดใกล้หมดอายุ"
                    hint="บัญชีที่จะหมดอายุภายใน 7 วัน · พักขายหรือแจ้งลูกค้าล่วงหน้าได้"
                    count={data.expiring.length}
                    tone="info"
                >
                    {data.expiring.map((s) => (
                        <li
                            key={s.set_id}
                            className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-3 text-sm"
                        >
                            <span className="font-medium">
                                {s.name} · ฟอร์มที่ {s.form_no}
                            </span>
                            <span className="text-xs text-muted-foreground">หมดอายุ {fmt(s.expires_at)}</span>
                            <span className="text-xs">
                                พร้อมขาย {s.available} · ขายแล้ว {s.sold}
                            </span>
                            <span className="ms-auto flex gap-2">
                                <Link
                                    href={`/admin/premium?tab=units&variant=${s.variant_id}`}
                                    className="rounded-full bg-muted px-3 py-1.5 text-xs"
                                >
                                    ดูสต๊อก
                                </Link>
                                {s.available > 0 && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={pending}
                                        onClick={() => void pauseSet(s.set_id, s.form_no)}
                                    >
                                        <Pause aria-hidden="true" /> พักขายทั้งฟอร์ม
                                    </Button>
                                )}
                            </span>
                        </li>
                    ))}
                </WorkCard>
            </div>

            <Sheet
                open={pick !== null}
                onOpenChange={(o) => !o && setPick(null)}
                side="right"
                title="เลือกจอที่จะส่งให้ลูกค้า"
                description={pick ? `${pick.claim.order_no} · แทน${slotText(pick.claim.old_slot)}` : undefined}
            >
                {pick && (
                    <ul className="flex flex-col gap-2">
                        {pick.units.length === 0 && (
                            <li className="rounded-xl bg-pastel-peach p-3 text-sm">ไม่มีจอว่าง กรุณาเติมสต๊อกก่อน</li>
                        )}
                        {pick.units.map((u) => (
                            <li key={u.id}>
                                <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() => replace(pick.claim.id, u.id)}
                                    className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left text-sm hover:border-primary"
                                >
                                    <Send aria-hidden="true" className="size-4 text-primary" />
                                    <span className="font-medium">
                                        ฟอร์มที่ {u.form_no} · {slotText(u.slot)}
                                    </span>
                                    <span className="ms-auto text-xs text-muted-foreground">
                                        {u.expires_at ? `หมดอายุ ${fmt(u.expires_at)}` : "ไม่มีวันหมดอายุ"}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </Sheet>

            <Modal
                open={reject !== null}
                onOpenChange={(o) => !o && setReject(null)}
                title="ไม่อนุมัติการเปลี่ยน"
                description="จอเดิมจะกลับมาให้ลูกค้าใช้ตามเดิม และลูกค้าได้รับแจ้งเตือนพร้อมเหตุผล"
                footer={
                    <Button loading={pending} disabled={(reject?.note.trim().length ?? 0) < 3} onClick={sendReject}>
                        ส่งผลให้ลูกค้า
                    </Button>
                }
            >
                <label className="flex flex-col gap-1 text-sm">
                    เหตุผล (ลูกค้าเห็น)
                    <textarea
                        value={reject?.note ?? ""}
                        rows={3}
                        maxLength={1000}
                        placeholder="เช่น ทดสอบแล้วเข้าสู่ระบบได้ปกติ กรุณาออกจากระบบแล้วเข้าใหม่"
                        onChange={(e) => reject && setReject({ ...reject, note: e.target.value })}
                        className="rounded-xl border border-input bg-card p-3"
                    />
                </label>
            </Modal>
        </div>
    );
}

/** การ์ด 1 หมวดงาน: หัว + ตัวเลข + คำอธิบาย + รายการ (ว่าง = ข้อความไม่มีงาน) */
function WorkCard({
    icon,
    title,
    hint,
    count,
    tone,
    className,
    children,
}: {
    icon: ReactNode;
    title: string;
    hint: string;
    count: number;
    tone: "danger" | "warning" | "info";
    className?: string;
    children: ReactNode;
}) {
    const badge = tone === "danger" ? "pink" : tone === "warning" ? "peach" : "lavender";
    return (
        <section className={`flex flex-col rounded-2xl border border-border bg-card ${className ?? ""}`}>
            <header className="flex items-center gap-2 border-b border-border px-5 py-4">
                <span className="text-primary [&_svg]:size-5">{icon}</span>
                <h2 className="font-medium">{title}</h2>
                <Badge tone={count ? badge : "neutral"}>{count}</Badge>
            </header>
            <div className="flex flex-col gap-3 p-5">
                <p className="text-xs text-muted-foreground">{hint}</p>
                {count ? (
                    <ul className="flex flex-col gap-2">{children}</ul>
                ) : (
                    <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                        ไม่มีงานค้าง
                    </p>
                )}
            </div>
        </section>
    );
}
