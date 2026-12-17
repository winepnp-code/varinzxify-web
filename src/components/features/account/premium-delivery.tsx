"use client";

import { CalendarClock, Copy, Eye, EyeOff, History, LifeBuoy, RefreshCw, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";

import { premiumClaim, premiumDelivery, premiumRenew } from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { isDateKind } from "@/lib/premium";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";

/** ข้อมูลรับสินค้าของออเดอร์ ← API GET /premium/orders/:id/delivery (premium.service.ts delivery) */
interface Field {
    key: string;
    kind: string;
    label: string;
    value: string;
    secret: boolean;
}
interface Unit {
    unit_id: string;
    no: number;
    slot: number | null;
    /** แจ้งเคลมแล้ว รอทีมงานตรวจ (ไม่แสดงค่าเดิม) */
    under_review: boolean;
    /** ชิ้นที่ทีมงานส่งแทนชิ้นที่แจ้งเคลม */
    replacement?: boolean;
    account_expires_at: string | null;
    claim_limit_reached?: boolean;
    invite_accept_by?: string | null;
    /** ต่ออายุจอนี้: ok = ต่อได้ · set_ends = บัญชีหมดก่อนวันใหม่ → ซื้อซ้ำแทน · null = แพ็กเกจไม่เปิดต่ออายุ */
    renew?: { status: "ok" | "set_ends"; until: string; price_satang: number } | null;
    fields: Field[];
}
/** ประวัติเคลม: สิทธิ์เดิม (จอ) → สิทธิ์ใหม่ (จอ) */
interface Claim {
    status: string;
    reason: string;
    admin_note: string | null;
    created_at: string;
    decided_at: string | null;
    old_slot: number | null;
    new_slot: number | null;
}
interface Item {
    order_item_id: string;
    product_name: string;
    variant_name: string;
    quantity: number;
    buyer_inputs: { label: string; value: string }[];
    claim_until: string | null;
    can_claim: boolean;
    rules: { title: string; body: string }[];
    claims?: Claim[];
    /** รอส่ง: จ่ายแล้วของไม่พอ · รอผู้ให้บริการ · คืนเงินแล้ว (null = ส่งแล้ว) */
    waiting?: "paid_no_stock" | "provider_pending" | "refunded" | null;
    /** รอของ: คิวที่เท่าไร (1 = คนถัดไปที่จะได้) */
    queue_position?: number | null;
    /** รายการต่ออายุ (ข้อมูลใช้งานอยู่ที่ออเดอร์เดิม) */
    renewal?: { slot: number | null; until: string | null } | null;
    /** ซื้อซ้ำ → หน้าสินค้า */
    buy_again_href?: string | null;
    units: Unit[];
}

/** ป้ายสถานะของรายการ */
function itemBadge(it: Item) {
    if (it.renewal) return { tone: "lavender" as const, text: "ต่ออายุ" };
    if (it.waiting === "paid_no_stock")
        return { tone: "peach" as const, text: it.queue_position ? `ชำระแล้ว · คิวที่ ${it.queue_position}` : "ชำระแล้ว · รอของเข้า" };
    if (it.waiting === "provider_pending") return { tone: "peach" as const, text: "ชำระแล้ว · กำลังออกสิทธิ์" };
    if (it.waiting === "refunded") return { tone: "neutral" as const, text: "คืนเงินเข้ายอดเงินแล้ว" };
    return { tone: "mint" as const, text: "รับทันที" };
}
interface Delivery {
    order_no: string;
    paid_at: string | null;
    items: Item[];
}

/** เวลาไทยเสมอ (ไม่ขึ้นกับเครื่องลูกค้า) */
export const thaiTime = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", {
        timeZone: "Asia/Bangkok",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }) + " น.";

/** ค่าที่แสดง: ช่องวันเวลาเก็บเป็น ISO → เวลาไทย · ช่องจอเก็บ "จอ 3" → "3" */
const shown = (f: Field) =>
    isDateKind(f.kind) && f.value ? thaiTime(f.value) : f.kind === "slot" ? f.value.replace(/^จอ\s*/, "") : f.value;

/** วันสำคัญของ 1 ชิ้น (แยกกัน): สิทธิ์ใช้ได้ถึง · ลิงก์หมดอายุ */
function datesOf(u: Unit) {
    const account = u.fields.find((f) => f.kind === "expires_at")?.value || null;
    const link = u.fields.find((f) => f.kind === "link_expires_at")?.value || null;
    return { access: u.account_expires_at ?? account, link: u.invite_accept_by ?? link };
}

const slotText = (s: number | null) => (s ? `จอ ${s}` : "ไม่มีหมายเลขจอ");

/** ข้อความของ 1 ชิ้น: แบบย่อ = ข้อมูลใช้งาน · แบบเต็ม = + ชื่อสินค้า + ช่วงเคลม */
function unitText(item: Item, u: Unit, full: boolean) {
    const lines: string[] = [];
    if (full) lines.push(`${item.product_name} · ${item.variant_name} (ชิ้นที่ ${u.no})`);
    // ไม่มีช่องจอในแม่แบบที่ส่งให้ลูกค้า → ใส่หมายเลขจอให้เอง
    if (u.slot && !u.fields.some((f) => f.kind === "slot")) lines.push(`จอ: ${u.slot}`);
    for (const f of u.fields) if (f.value && !isDateKind(f.kind)) lines.push(`${f.label}: ${shown(f)}`);
    const d = datesOf(u);
    if (d.access) lines.push(`ใช้ได้ถึง: ${thaiTime(d.access)}`);
    if (d.link) lines.push(`${u.invite_accept_by ? "รับคำเชิญภายใน" : "ลิงก์หมดอายุ"}: ${thaiTime(d.link)}`);
    if (full && item.claim_until) lines.push(`แจ้งเคลมได้ถึง: ${thaiTime(item.claim_until)}`);
    return lines.join("\n");
}

const rulesText = (item: Item) => item.rules.map((r) => `【${r.title}】\n${r.body}`).join("\n\n");

async function copy(text: string, what = "คัดลอกแล้ว") {
    try {
        await navigator.clipboard.writeText(text);
        toast.success(what);
    } catch {
        toast.error("คัดลอกไม่สำเร็จ กรุณาเลือกข้อความแล้วคัดลอกเอง");
    }
}

/** ประวัติเคลม 1 รายการ → ป้าย + ข้อความอ่านง่าย */
function claimLine(c: Claim) {
    const when = thaiTime(c.decided_at ?? c.created_at);
    if (c.status === "replaced")
        return {
            tone: "mint" as const,
            badge: "เปลี่ยนแล้ว",
            text: `${slotText(c.old_slot)} → เปลี่ยนเป็น${slotText(c.new_slot)} · ${when}`,
        };
    if (c.status === "rejected")
        return {
            tone: "neutral" as const,
            badge: "ไม่อนุมัติ",
            text: `${slotText(c.old_slot)}${c.admin_note ? ` · ${c.admin_note}` : ""} · ${when}`,
        };
    return { tone: "peach" as const, badge: "รอตรวจ", text: `${slotText(c.old_slot)} · แจ้งเมื่อ ${when}` };
}

/**
 * การ์ดรับสินค้าแอปพรีเมียม: ถอดรหัสเมื่อกดดูเท่านั้น (ไม่เก็บในแคช/localStorage)
 * ปุ่มคัดลอก: «คัดลอกช่องนี้» · «คัดลอกรายการนี้» · «คัดลอกที่เลือก» · «คัดลอกทั้งรอบซื้อ» · สลับแบบย่อ/แบบเต็ม
 * แยกวัน: สิทธิ์ใช้ได้ถึง · ลิงก์หมดอายุ · แจ้งเคลมได้ถึง · ประวัติเคลม (สิทธิ์เดิม → ใหม่)
 * ใช้ใน /account/orders/[id], ประวัติการสั่งซื้อ (order-list.tsx) และสินค้าของฉัน (/account/packages)
 */
export default function PremiumDelivery({ orderId }: { orderId: string }) {
    const [data, setData] = useState<Delivery | null>(null);
    const [full, setFull] = useState(false);
    const [picked, setPicked] = useState<Set<string>>(new Set());
    const [pending, start] = useTransition();
    // แจ้งเคลม: ชิ้นที่เลือก + อาการ → ทีมงานตรวจแล้วส่งชุดใหม่ให้ (API POST /premium/units/:id/claim)
    const [claiming, setClaiming] = useState<Unit | null>(null);
    const [reason, setReason] = useState("");
    // ต่ออายุ: key ต่อจอ (กดซ้ำ/เน็ตหลุด = ออเดอร์เดิม ไม่หักซ้ำ) → API POST /premium/units/:id/renew
    const renewKeys = useRef(new Map<string, string>());

    async function renew(it: Item, u: Unit) {
        if (!u.renew) return;
        const ok = await confirm({
            title: `ต่ออายุ${slotText(u.slot)}`,
            description: `${it.product_name} · ${it.variant_name}\nใช้ได้ถึง ${thaiTime(u.renew.until)} · ตัดยอดเงิน ${formatTHB(u.renew.price_satang)}`,
            confirmText: "ต่ออายุ",
        });
        if (!ok) return;
        if (!renewKeys.current.has(u.unit_id)) renewKeys.current.set(u.unit_id, crypto.randomUUID());
        start(async () => {
            const res = await premiumRenew(u.unit_id, renewKeys.current.get(u.unit_id)!);
            if (!res.ok) {
                renewKeys.current.delete(u.unit_id);
                return void toast.error(res.message);
            }
            renewKeys.current.delete(u.unit_id);
            toast.success("ต่ออายุสำเร็จ", {
                description: res.data.account_expires_at ? `ใช้ได้ถึง ${thaiTime(res.data.account_expires_at)}` : undefined,
            });
            const again = await premiumDelivery(orderId);
            if (again.ok) setData(again.data as Delivery);
        });
    }

    const load = () =>
        start(async () => {
            const res = await premiumDelivery(orderId);
            if (res.ok) setData(res.data as Delivery);
            else toast.error(res.message);
        });

    function submitClaim() {
        if (!claiming) return;
        start(async () => {
            const res = await premiumClaim(claiming.unit_id, reason);
            if (!res.ok) return void toast.error(res.message);
            toast.success("รับเรื่องแล้ว ทีมงานจะตรวจและส่งข้อมูลชุดใหม่ให้", {
                description: `เลขที่แจ้ง ${res.data.ticket_no}`,
            });
            setClaiming(null);
            setReason("");
            setPicked(new Set());
            const again = await premiumDelivery(orderId);
            if (again.ok) setData(again.data as Delivery);
        });
    }

    if (!data)
        return (
            <Button variant="soft" size="sm" className="w-fit" loading={pending} onClick={load}>
                {pending ? null : <Eye aria-hidden="true" />}
                ดูข้อมูลการใช้งาน
            </Button>
        );

    // ทั้งรอบซื้อ = เฉพาะชิ้นที่ใช้งานได้ของออเดอร์นี้ (ชิ้นที่แจ้งเคลมแล้วไม่รวม)
    const all = data.items.flatMap((it) => it.units.filter((u) => !u.under_review).map((u) => ({ it, u })));
    const textOf = (list: typeof all) => {
        const body = list.map(({ it, u }) => unitText(it, u, full)).join("\n\n");
        if (!full) return body;
        // แบบเต็ม: ต่อท้ายวิธีใช้งาน/กฎ (ฉบับที่บันทึกไว้ตอนซื้อ)
        const rules = [...new Set(list.map(({ it }) => it))].map(rulesText).filter(Boolean).join("\n\n");
        return [`คำสั่งซื้อ ${data.order_no}`, body, rules].filter(Boolean).join("\n\n");
    };
    const toggle = (id: string) =>
        setPicked((s) => {
            const n = new Set(s);
            if (n.has(id)) n.delete(id);
            else n.add(id);
            return n;
        });

    return (
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-pastel-mint/40 p-4">
            {/* หัวการ์ด: เลขออเดอร์ · วันเวลาซื้อ */}
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <p className="font-medium">คำสั่งซื้อ {data.order_no}</p>
                    {/* เวลาชำระละเอียดถึงวินาที = ลำดับคิวที่ระบบใช้ */}
                    {data.paid_at && (
                        <p className="text-sm text-muted-foreground">
                            ซื้อเมื่อ{" "}
                            {new Date(data.paid_at).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "medium" })}
                        </p>
                    )}
                </div>
                <Button size="sm" variant="ghost" onClick={() => setData(null)}>
                    <EyeOff aria-hidden="true" /> ซ่อนข้อมูล
                </Button>
            </div>

            {/* แถบคัดลอก */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-card p-2">
                <div role="group" aria-label="รูปแบบข้อความ" className="flex rounded-full bg-muted p-1 text-sm">
                    {[
                        { v: false, label: "แบบย่อ" },
                        { v: true, label: "แบบเต็ม (มีกฎ)" },
                    ].map((o) => (
                        <button
                            key={o.label}
                            type="button"
                            aria-pressed={full === o.v}
                            onClick={() => setFull(o.v)}
                            className={cn(
                                "rounded-full px-3 py-1",
                                full === o.v ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                            )}
                        >
                            {o.label}
                        </button>
                    ))}
                </div>
                <span className="ms-auto" />
                <Button
                    size="sm"
                    variant="ghost"
                    disabled={!picked.size}
                    onClick={() =>
                        void copy(
                            textOf(all.filter(({ u }) => picked.has(u.unit_id))),
                            `คัดลอก ${picked.size} รายการแล้ว`,
                        )
                    }
                >
                    <Copy aria-hidden="true" /> คัดลอกที่เลือก ({picked.size})
                </Button>
                <Button size="sm" disabled={!all.length} onClick={() => void copy(textOf(all), "คัดลอกทั้งรอบซื้อแล้ว")}>
                    <Copy aria-hidden="true" /> คัดลอกทั้งรอบซื้อ ({all.length})
                </Button>
            </div>

            {data.items.map((it) => (
                <section key={it.order_item_id} className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">
                            {it.product_name} · {it.variant_name}
                        </h3>
                        <Badge tone="lavender">× {it.quantity}</Badge>
                        <Badge tone={itemBadge(it).tone}>{itemBadge(it).text}</Badge>
                    </div>
                    {it.renewal && (
                        <p className="text-sm text-muted-foreground">
                            ต่ออายุ{slotText(it.renewal.slot)}
                            {it.renewal.until ? ` ถึง ${thaiTime(it.renewal.until)}` : ""} · ข้อมูลใช้งานอยู่ที่คำสั่งซื้อเดิม
                        </p>
                    )}
                    {(it.waiting === "paid_no_stock" || it.waiting === "provider_pending") && (
                        <p className="rounded-xl bg-pastel-peach/50 p-3 text-sm">
                            {it.waiting === "paid_no_stock"
                                ? `ได้รับเงินแล้ว รอของเข้า${it.queue_position ? ` · คุณอยู่คิวที่ ${it.queue_position}` : ""} · ร้านเติมของแล้วระบบส่งให้ตามลำดับที่ชำระ หรือคืนเงินเข้ายอดเงินในเว็บ (แจ้งเตือนให้ทราบ)`
                                : "ได้รับเงินแล้ว ระบบกำลังขอสิทธิ์จากผู้ให้บริการ ข้อมูลจะแสดงที่นี่เมื่อพร้อม"}
                        </p>
                    )}
                    {it.buyer_inputs.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                            ข้อมูลที่คุณกรอก: {it.buyer_inputs.map((b) => `${b.label} ${b.value}`).join(" · ")}
                        </p>
                    )}
                    {it.claim_until && (
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <CalendarClock aria-hidden="true" className="size-4" />
                            แจ้งเคลมได้ถึง {thaiTime(it.claim_until)}
                        </p>
                    )}

                    <ul className="grid gap-3 sm:grid-cols-2">
                        {it.units.map((u) =>
                            u.under_review ? (
                                <li
                                    key={u.unit_id}
                                    className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-card/60 p-4 text-sm"
                                >
                                    <span className="font-medium">
                                        ชิ้นที่ {u.no} · {slotText(u.slot)}
                                    </span>
                                    <Badge tone="peach" className="w-fit">
                                        แจ้งเคลมแล้ว · รอทีมงานตรวจสอบ
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">
                                        ทีมงานจะส่งข้อมูลชุดใหม่ให้ในการ์ดนี้ ติดตามได้ที่เมนู แจ้งเคลมสินค้า
                                    </span>
                                </li>
                            ) : (
                                <UnitCard
                                    key={u.unit_id}
                                    u={u}
                                    picked={picked.has(u.unit_id)}
                                    onPick={() => toggle(u.unit_id)}
                                    onCopy={() =>
                                        void copy(
                                            full ? textOf([{ it, u }]) : unitText(it, u, false),
                                            `คัดลอกรายการชิ้นที่ ${u.no} แล้ว`,
                                        )
                                    }
                                    onClaim={it.can_claim && !u.claim_limit_reached ? () => setClaiming(u) : undefined}
                                    onRenew={u.renew?.status === "ok" ? () => void renew(it, u) : undefined}
                                    buyAgainHref={u.renew?.status === "set_ends" ? (it.buy_again_href ?? null) : null}
                                />
                            ),
                        )}
                    </ul>

                    {(it.claims?.length ?? 0) > 0 && (
                        <div className="rounded-xl bg-card p-3 text-sm">
                            <p className="mb-2 flex items-center gap-1.5 font-medium">
                                <History aria-hidden="true" className="size-4" /> ประวัติการเคลม
                            </p>
                            <ul className="flex flex-col gap-1.5">
                                {it.claims!.map((c, n) => {
                                    const l = claimLine(c);
                                    return (
                                        <li key={n} className="flex flex-wrap items-center gap-2">
                                            <Badge tone={l.tone}>{l.badge}</Badge>
                                            <span className="text-muted-foreground">{l.text}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}

                    {it.rules.length > 0 && (
                        <details className="rounded-xl bg-card p-3 text-sm">
                            <summary className="cursor-pointer font-medium">วิธีใช้งานและกฎ</summary>
                            <ol className="mt-2 flex flex-col gap-2">
                                {it.rules.map((r, i) => (
                                    <li key={i}>
                                        <b>{r.title}</b>
                                        <p className="whitespace-pre-line text-muted-foreground">{r.body}</p>
                                    </li>
                                ))}
                            </ol>
                        </details>
                    )}
                </section>
            ))}

            <Modal
                open={claiming !== null}
                onOpenChange={(o) => !o && setClaiming(null)}
                title={`แจ้งเคลมชิ้นที่ ${claiming?.no ?? ""}${claiming?.slot ? ` (จอ ${claiming.slot})` : ""}`}
                description="ทีมงานจะตรวจและส่งข้อมูลชุดใหม่ให้เฉพาะชิ้นนี้ ชิ้นอื่นใช้งานได้ตามปกติ"
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setClaiming(null)}>
                            ยกเลิก
                        </Button>
                        <Button loading={pending} disabled={reason.trim().length < 3} onClick={submitClaim}>
                            ส่งแจ้งเคลม
                        </Button>
                    </>
                }
            >
                <label className="flex flex-col gap-1 text-sm">
                    อาการที่พบ
                    <textarea
                        value={reason}
                        maxLength={1000}
                        rows={3}
                        placeholder="เช่น เข้าสู่ระบบไม่ได้ รหัสผ่านถูกเปลี่ยน"
                        onChange={(e) => setReason(e.target.value)}
                        className="rounded-xl border border-input bg-card p-3"
                    />
                </label>
            </Modal>
        </div>
    );
}

/** การ์ด 1 ชิ้น: ช่องข้อมูล («คัดลอกช่องนี้») · วันสำคัญแยกกัน · «คัดลอกรายการนี้» · แจ้งเคลม */
function UnitCard({
    u,
    picked,
    onPick,
    onCopy,
    onClaim,
    onRenew,
    buyAgainHref,
}: {
    u: Unit;
    picked: boolean;
    onPick: () => void;
    onCopy: () => void;
    onClaim?: () => void;
    /** ต่ออายุจอเดิม (ชุดยังใช้ได้ถึงวันใหม่) */
    onRenew?: () => void;
    /** บัญชีหมดก่อน → ซื้อซ้ำที่หน้าสินค้า */
    buyAgainHref?: string | null;
}) {
    const d = datesOf(u);
    return (
        <li
            className={cn(
                "flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors",
                picked ? "border-primary" : "border-border",
            )}
        >
            <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" className="size-4 accent-primary" checked={picked} onChange={onPick} />
                    ชิ้นที่ {u.no} · {slotText(u.slot)}
                </label>
                {u.replacement && <Badge tone="lavender">ชิ้นทดแทน</Badge>}
            </div>
            <dl className="divide-y divide-border">
                {u.fields
                    .filter((f) => f.value && !isDateKind(f.kind))
                    .map((f) => (
                        <div key={f.key + f.label} className="flex items-center justify-between gap-2 py-2 text-sm">
                            <div className="min-w-0">
                                <dt className="text-xs text-muted-foreground">{f.label}</dt>
                                <dd className="select-all break-words whitespace-pre-wrap font-medium [overflow-wrap:anywhere]">{shown(f)}</dd>
                            </div>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="shrink-0"
                                aria-label={`คัดลอกช่องนี้: ${f.label}`}
                                onClick={() => void copy(shown(f), `คัดลอก${f.label}แล้ว`)}
                            >
                                <Copy aria-hidden="true" /> <span className="hidden sm:inline">คัดลอก</span>
                            </Button>
                        </div>
                    ))}
            </dl>
            {(d.access || d.link) && (
                <dl className="grid gap-1 rounded-lg bg-muted/60 p-2.5 text-xs">
                    {d.access && (
                        <div className="flex justify-between gap-2">
                            <dt className="text-muted-foreground">สิทธิ์ใช้ได้ถึง</dt>
                            <dd className="font-medium">{thaiTime(d.access)}</dd>
                        </div>
                    )}
                    {d.link && (
                        <div className="flex justify-between gap-2">
                            <dt className="text-muted-foreground">{u.invite_accept_by ? "รับคำเชิญภายใน" : "ลิงก์หมดอายุ"}</dt>
                            <dd className="font-medium">{thaiTime(d.link)}</dd>
                        </div>
                    )}
                </dl>
            )}
            <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="soft" onClick={onCopy}>
                    <Copy aria-hidden="true" /> คัดลอกรายการนี้
                </Button>
                {onRenew && (
                    <Button size="sm" variant="soft" onClick={onRenew}>
                        <RefreshCw aria-hidden="true" /> ต่ออายุ {u.renew ? formatTHB(u.renew.price_satang) : ""}
                    </Button>
                )}
                {buyAgainHref && (
                    <Link
                        href={buyAgainHref}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-primary hover:bg-primary/10"
                    >
                        <ShoppingBag aria-hidden="true" className="size-4" /> ซื้อซ้ำ
                    </Link>
                )}
                {onClaim && (
                    <Button size="sm" variant="ghost" onClick={onClaim}>
                        <LifeBuoy aria-hidden="true" /> ใช้งานไม่ได้? แจ้งเคลม
                    </Button>
                )}
            </div>
            {buyAgainHref && (
                <p className="text-xs text-muted-foreground">บัญชีของจอนี้ใช้ได้ไม่ถึงรอบใหม่ จึงต่ออายุไม่ได้ กดซื้อซ้ำเพื่อรับจอใหม่</p>
            )}
        </li>
    );
}
