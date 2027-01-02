"use client";

import { CalendarClock, Copy, Eye, History, LifeBuoy, RefreshCw, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";

import { premiumClaim, premiumDelivery } from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { premiumRenew, purchaseUnsure } from "@/lib/purchase-result";
import { copyToClipboard } from "@/lib/clipboard";
import { copyText, datesOf, type DeliveryField, shownValue, thaiTime, unitBlock } from "@/lib/delivery-text";
import { isDateKind } from "@/lib/premium";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

/** ข้อมูลรับสินค้าของออเดอร์ ← API GET /premium/orders/:id/delivery (premium.service.ts delivery) */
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
    fields: DeliveryField[];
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
        return {
            tone: "peach" as const,
            text: it.queue_position ? `ชำระแล้ว · คิวที่ ${it.queue_position}` : "ชำระแล้ว · รอของเข้า",
        };
    if (it.waiting === "provider_pending") return { tone: "peach" as const, text: "ชำระแล้ว · กำลังออกสิทธิ์" };
    if (it.waiting === "refunded") return { tone: "neutral" as const, text: "คืนเงินเข้ายอดเงินแล้ว" };
    return { tone: "mint" as const, text: "รับทันที" };
}
interface Delivery {
    order_no: string;
    paid_at: string | null;
    items: Item[];
}

const slotText = (s: number | null) => (s ? `จอ ${s}` : "ไม่มีหมายเลขจอ");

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
 * ปุ่ม «ดูข้อมูลการใช้งาน» → กล่อง «ข้อมูลการสั่งซื้อ» ของแอปพรีเมียม (ถอดรหัสเมื่อกดดูเท่านั้น ไม่เก็บในแคช/localStorage)
 *   บน: ข้อความพร้อมคัดลอก (ข้อมูล + กฎการใช้งาน ← lib/delivery-text.ts) + ปุ่มใหญ่ «คัดลอกทั้งหมด»
 *   ล่าง: «ดูแยกทีละชิ้น» = คัดลอกรายช่อง/รายชิ้น · ติ๊กเลือกบางชิ้น · ต่ออายุ · แจ้งเคลม · ประวัติเคลม
 * แยกวัน: สิทธิ์ใช้ได้ถึง · ลิงก์หมดอายุ · แจ้งเคลมได้ถึง
 * ใช้ใน /account/orders/[id], ประวัติการสั่งซื้อ (order-list.tsx) และสินค้าของฉัน (my-products.tsx)
 * คัดลอกหลายคำสั่งซื้อพร้อมกัน → order-copy.tsx
 */
export default function PremiumDelivery({ orderId }: { orderId: string }) {
    const [data, setData] = useState<Delivery | null>(null);
    const [withRules, setWithRules] = useState(true);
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
                if (!purchaseUnsure(res.code)) renewKeys.current.delete(u.unit_id); // ผลไม่แน่ = key เดิม กันหักเงินซ้ำ
                return void toast.error(res.message);
            }
            renewKeys.current.delete(u.unit_id);
            toast.success("ต่ออายุสำเร็จ", {
                description: res.data.account_expires_at
                    ? `ใช้ได้ถึง ${thaiTime(res.data.account_expires_at)}`
                    : undefined,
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

    // ทุกชิ้นที่ใช้งานได้ของออเดอร์นี้ (ชิ้นที่แจ้งเคลมแล้วไม่รวม) · ติ๊กบางชิ้น = คัดลอกเฉพาะที่ติ๊ก
    const all = (data?.items ?? []).flatMap((it) => it.units.filter((u) => !u.under_review).map((u) => ({ it, u })));
    const textOf = (list: typeof all) =>
        data
            ? copyText(
                  [
                      {
                          order_no: data.order_no,
                          paid_at: data.paid_at,
                          blocks: list.map(({ it, u }) => unitBlock(it, u)),
                      },
                  ],
                  withRules,
              )
            : "";
    const chosen = picked.size ? all.filter(({ u }) => picked.has(u.unit_id)) : all;
    const text = textOf(chosen);
    const hasRules = chosen.some(({ it, u }) => unitBlock(it, u).rules);
    const toggle = (id: string) =>
        setPicked((s) => {
            const n = new Set(s);
            if (n.has(id)) n.delete(id);
            else n.add(id);
            return n;
        });

    return (
        <>
            <Button variant="soft" size="sm" className="w-fit" loading={pending && !data} onClick={load}>
                {pending && !data ? null : <Eye aria-hidden="true" />}
                ดูข้อมูลการใช้งาน
            </Button>
            <Modal
                open={data !== null}
                onOpenChange={(o) => {
                    if (o) return;
                    setData(null);
                    setPicked(new Set());
                }}
                size="lg"
                title="ข้อมูลการสั่งซื้อ"
                description={
                    data && (
                        <>
                            {data.order_no}
                            {/* เวลาชำระละเอียดถึงวินาที = ลำดับคิวที่ระบบใช้ */}
                            {data.paid_at &&
                                ` · ซื้อเมื่อ ${new Date(data.paid_at).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "medium" })}`}
                        </>
                    )
                }
                footer={
                    all.length > 0 && (
                        <div className="flex w-full flex-col gap-3">
                            {hasRules && (
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="size-4 accent-primary"
                                        checked={withRules}
                                        onChange={(e) => setWithRules(e.target.checked)}
                                    />
                                    รวมกฎการใช้งาน
                                </label>
                            )}
                            <Button
                                className="w-full"
                                onClick={() => void copyToClipboard(text, `คัดลอก ${chosen.length} ชิ้นแล้ว`)}
                            >
                                <Copy aria-hidden="true" />
                                {picked.size
                                    ? `คัดลอกที่เลือก (${chosen.length} ชิ้น)`
                                    : `คัดลอกทั้งหมด${all.length > 1 ? ` (${all.length} ชิ้น)` : ""}`}
                            </Button>
                        </div>
                    )
                }
            >
                {data && (
                    <div className="flex flex-col gap-4">
                        {all.length > 0 && (
                            <pre
                                aria-label="ข้อความที่จะคัดลอก"
                                className="max-h-[40dvh] select-text overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-muted/50 p-4 font-sans text-sm [overflow-wrap:anywhere]"
                            >
                                <Linked text={text} />
                            </pre>
                        )}
                        {all.length > 0 ? (
                            <details className="rounded-xl border border-border p-3">
                                <summary className="cursor-pointer font-medium">ดูแยกทีละชิ้น · ต่ออายุ · แจ้งเคลม</summary>
                                <div className="mt-3 flex flex-col gap-4">{sections(data)}</div>
                            </details>
                        ) : (
                            // ยังไม่มีข้อมูลให้คัดลอก (รอของ/รอตรวจเคลม/ต่ออายุ) → แสดงสถานะเลย
                            sections(data)
                        )}
                    </div>
                )}
            </Modal>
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
        </>
    );

    /** รายละเอียดทีละรายการ */
    function sections(d: Delivery) {
        return d.items.map((it) => (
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
                                onCopy={() => void copyToClipboard(textOf([{ it, u }]), `คัดลอกรายการชิ้นที่ ${u.no} แล้ว`)}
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
        ));
    }
}

/** ข้อความที่กดลิงก์ได้ (เช่น ลิงก์เชิญ) */
function Linked({ text }: { text: string }) {
    return text.split(/(https?:\/\/\S+)/).map((part, n) =>
        n % 2 ? (
            <a key={n} href={part} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                {part}
            </a>
        ) : (
            part
        ),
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
                                <dd className="select-all break-words whitespace-pre-wrap font-medium [overflow-wrap:anywhere]">
                                    {shownValue(f)}
                                </dd>
                            </div>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="shrink-0"
                                aria-label={`คัดลอกช่องนี้: ${f.label}`}
                                onClick={() => void copyToClipboard(shownValue(f), `คัดลอก${f.label}แล้ว`)}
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
                            <dt className="text-muted-foreground">
                                {u.invite_accept_by ? "รับคำเชิญภายใน" : "ลิงก์หมดอายุ"}
                            </dt>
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
