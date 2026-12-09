"use client";

import { Copy, Eye, EyeOff, LifeBuoy } from "lucide-react";
import { useState, useTransition } from "react";

import { premiumClaim, premiumDelivery } from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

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
    account_expires_at: string | null;
    fields: Field[];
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
    units: Unit[];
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

/** ค่าที่แสดง: วันหมดอายุเก็บเป็น ISO → แสดงเวลาไทย */
const shown = (f: Field) =>
    f.kind === "expires_at" && f.value
        ? thaiTime(f.value)
        : f.kind === "slot"
          ? f.value.replace(/^จอ\s*/, "") // เก็บเป็น "จอ 3" → แสดง "จอ: 3"
          : f.value;
/** วันใช้ได้ถึงของลูกค้า ซ้ำกับช่องหมดอายุของบัญชีหรือไม่ (ซ้ำ = ไม่ต้องแสดงอีกบรรทัด) */
const sameExpiry = (u: Unit) =>
    u.fields.some(
        (f) =>
            f.kind === "expires_at" && u.account_expires_at && Date.parse(f.value) === Date.parse(u.account_expires_at),
    );

/** ข้อความของ 1 หน่วย: แบบย่อ = เฉพาะข้อมูลใช้งาน · แบบเต็ม = + ชื่อสินค้า จอ วันหมดอายุ */
function unitText(item: Item, u: Unit, full: boolean) {
    const lines: string[] = [];
    if (full) lines.push(`${item.product_name} · ${item.variant_name} (ชิ้นที่ ${u.no})`);
    // ไม่มีช่องจอในแม่แบบที่ส่งให้ลูกค้า → ใส่หมายเลขจอให้เอง
    if (u.slot && !u.fields.some((f) => f.kind === "slot")) lines.push(`จอ: ${u.slot}`);
    for (const f of u.fields) if (f.value) lines.push(`${f.label}: ${shown(f)}`);
    if (full && u.account_expires_at && !sameExpiry(u)) lines.push(`ใช้ได้ถึง: ${thaiTime(u.account_expires_at)}`);
    return lines.join("\n");
}

function rulesText(item: Item) {
    return item.rules.map((r) => `【${r.title}】\n${r.body}`).join("\n\n");
}

async function copy(text: string, what = "คัดลอกแล้ว") {
    try {
        await navigator.clipboard.writeText(text);
        toast.success(what);
    } catch {
        toast.error("คัดลอกไม่สำเร็จ กรุณาเลือกข้อความแล้วคัดลอกเอง");
    }
}

/**
 * การ์ดรับสินค้าแอปพรีเมียม: ถอดรหัสเมื่อกดดูเท่านั้น (ไม่เก็บในแคช/localStorage)
 * ปุ่มคัดลอก: รายช่อง · ทั้งชิ้น · เฉพาะที่เลือก · ทั้งรอบการซื้อ · สลับแบบย่อ/แบบเต็ม
 * ใช้ในหน้า /account/orders/[id]
 */
export default function PremiumDelivery({ orderId }: { orderId: string }) {
    const [data, setData] = useState<Delivery | null>(null);
    const [full, setFull] = useState(false);
    const [picked, setPicked] = useState<Set<string>>(new Set());
    const [pending, start] = useTransition();
    // แจ้งเคลม: หน่วยที่เลือก + อาการ → API ส่งหน่วยทดแทนอัตโนมัติถ้ามีของ
    const [claiming, setClaiming] = useState<Unit | null>(null);
    const [reason, setReason] = useState("");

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
            toast.success(res.data.replaced ? "ส่งข้อมูลชุดใหม่ให้แล้ว" : "รับเรื่องแล้ว ทีมงานจะติดต่อกลับ", {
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

    // คัดลอกทั้งหมด = เฉพาะหน่วยที่ใช้งานได้ (หน่วยที่แจ้งเคลมแล้วไม่รวม)
    const all = data.items.flatMap((it) => it.units.filter((u) => !u.under_review).map((u) => ({ it, u })));
    const textOf = (list: typeof all) => {
        const body = list.map(({ it, u }) => unitText(it, u, full)).join("\n\n");
        if (!full) return body;
        // แบบเต็ม: ต่อท้ายวิธีใช้งาน/กฎของสินค้า (ตามฉบับที่บันทึกไว้ตอนซื้อ)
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
        <div className="flex flex-col gap-3 rounded-xl bg-pastel-mint/60 p-4">
            <div className="flex flex-wrap items-center gap-2">
                <div role="group" aria-label="รูปแบบข้อความ" className="flex rounded-full bg-card p-1 text-sm">
                    {[
                        { v: false, label: "แบบย่อ" },
                        { v: true, label: "แบบเต็ม" },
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
                <Button size="sm" variant="soft" onClick={() => void copy(textOf(all), "คัดลอกทั้งรอบการซื้อแล้ว")}>
                    <Copy aria-hidden="true" /> คัดลอกทั้งหมด ({all.length})
                </Button>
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
                <Button size="sm" variant="ghost" className="ms-auto" onClick={() => setData(null)}>
                    <EyeOff aria-hidden="true" /> ซ่อน
                </Button>
            </div>

            {data.items.map((it) => (
                <section key={it.order_item_id} className="flex flex-col gap-2">
                    <p className="text-sm text-muted-foreground">
                        {it.product_name} · {it.variant_name} × {it.quantity}
                        {data.paid_at && ` · ซื้อเมื่อ ${thaiTime(data.paid_at)}`}
                        {it.claim_until && ` · แจ้งเคลมได้ถึง ${thaiTime(it.claim_until)}`}
                    </p>
                    {it.buyer_inputs.length > 0 && (
                        <p className="text-sm">
                            ข้อมูลที่คุณกรอก: {it.buyer_inputs.map((b) => `${b.label} ${b.value}`).join(" · ")}
                        </p>
                    )}
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {it.units.map((u) =>
                            u.under_review ? (
                                <li
                                    key={u.unit_id}
                                    className="flex flex-col gap-1 rounded-xl border border-dashed border-border bg-card/60 p-3 text-sm"
                                >
                                    <span className="font-medium">
                                        ชิ้นที่ {u.no}
                                        {u.slot ? ` · จอ ${u.slot}` : ""}
                                    </span>
                                    <Badge tone="peach" className="w-fit">
                                        แจ้งเคลมแล้ว · รอทีมงานตรวจสอบ
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">ติดตามได้ที่เมนู แจ้งเคลมสินค้า</span>
                                </li>
                            ) : (
                                <li
                                    key={u.unit_id}
                                    className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3"
                                >
                                    <label className="flex items-center gap-2 text-sm font-medium">
                                        <input
                                            type="checkbox"
                                            className="size-4 accent-primary"
                                            checked={picked.has(u.unit_id)}
                                            onChange={() => toggle(u.unit_id)}
                                        />
                                        ชิ้นที่ {u.no}
                                        {u.slot ? ` · จอ ${u.slot}` : ""}
                                    </label>
                                    <dl className="divide-y divide-border">
                                        {u.fields
                                            .filter((f) => f.value)
                                            .map((f) => (
                                                <div
                                                    key={f.key + f.label}
                                                    className="flex items-center justify-between gap-2 py-1.5 text-sm"
                                                >
                                                    <div className="min-w-0">
                                                        <dt className="text-muted-foreground">{f.label}</dt>
                                                        <dd className="select-all break-all whitespace-pre-wrap">
                                                            {shown(f)}
                                                        </dd>
                                                    </div>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        aria-label={`คัดลอก${f.label}`}
                                                        onClick={() => void copy(shown(f), `คัดลอก${f.label}แล้ว`)}
                                                    >
                                                        <Copy aria-hidden="true" />
                                                    </Button>
                                                </div>
                                            ))}
                                    </dl>
                                    {u.account_expires_at && !sameExpiry(u) && (
                                        <p className="text-xs text-muted-foreground">
                                            ใช้ได้ถึง {thaiTime(u.account_expires_at)}
                                        </p>
                                    )}
                                    <Button
                                        size="sm"
                                        variant="soft"
                                        onClick={() =>
                                            void copy(
                                                full ? textOf([{ it, u }]) : unitText(it, u, false),
                                                `คัดลอกชิ้นที่ ${u.no} แล้ว`,
                                            )
                                        }
                                    >
                                        <Copy aria-hidden="true" /> คัดลอกชิ้นนี้
                                    </Button>
                                    {it.can_claim && (
                                        <Button size="sm" variant="ghost" onClick={() => setClaiming(u)}>
                                            <LifeBuoy aria-hidden="true" /> ใช้งานไม่ได้? แจ้งเคลม
                                        </Button>
                                    )}
                                </li>
                            ),
                        )}
                    </ul>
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
                title={`แจ้งเคลมชิ้นที่ ${claiming?.no ?? ""}`}
                description="ถ้ามีของพร้อม ระบบส่งข้อมูลชุดใหม่ให้ทันที ไม่มีของ ทีมงานจะติดต่อกลับ"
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
