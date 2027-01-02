"use client";

import { CreditCard, Minus, Plus, QrCode, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState, useTransition } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { premiumBuy, premiumBuyDirect, premiumStock } from "@/app/actions/premium";
import { usePayMethod } from "@/components/features/scan-pay/pay-method";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";

import CardTokenForm, { OMISE_PUBLIC_KEY } from "./card-token-form";

/** ข้อมูลก่อนซื้อของแพ็กเกจพรีเมียม ← API GET /premium/products/:id (ไม่มีค่าความลับ) */
export interface PremiumInfo {
    variant_id: string;
    product_id: string;
    /** null = ผู้ให้บริการออกโค้ดให้ (ไม่ใช้สต๊อกร้าน) */
    available: number | null;
    /** พร้อมส่ง = ของหมดกดซื้อไม่ได้ · พรีออเดอร์ = จ่ายเต็มแล้วรอคิว */
    sale_type: "instant" | "preorder";
    lead_days_min: number | null;
    lead_days_max: number | null;
    /** จำนวนคนที่จ่ายแล้วรอของ */
    waiting: number;
    renewable?: boolean;
    /** ช่องทางจ่ายตรงที่ร้านเปิด (ค่าตั้ง premium + Omise ที่ API) */
    direct?: { promptpay: boolean; card: boolean };
    /** ราคาของคนที่ล็อกอิน ← API GET /premium/products/:id/me (ตัวแทน/VIP + โควตา) */
    my?: { tier: "retail" | "reseller"; final_unit_satang: number; vip_percent: number; quota_left: number | null } | null;
    expiry_mode: string;
    duration_days: number | null;
    claim_days: number | null;
    buyer_fields: { key: string; kind: string; label: string; required: boolean }[];
    delivers: { kind: string; label: string }[];
    rules: { title: string; body: string }[];
}

/**
 * ซื้อทันทีด้วยยอดเงินในเว็บ (แทนปุ่มใส่ตะกร้า) — ใช้ใน package-picker.tsx เมื่อแพ็กเกจเป็นแบบพรีเมียม
 * ไม่มีการจองสต๊อก: กดซื้อ → API ตัดเงิน + ตัดสต๊อก + ส่งมอบในธุรกรรมเดียว (DB buy_now)
 * idempotency key เก็บใน ref: กดซ้ำ/เน็ตหลุดแล้วกดใหม่ = ได้ออเดอร์เดิม ไม่หักเงินซ้ำ
 */
type Method = "wallet" | "promptpay" | "card";

export default function PremiumBuy({
    info,
    unitPrice,
    balance,
    loggedIn,
    productSlug,
}: {
    info: PremiumInfo;
    unitPrice: number;
    balance: number | null;
    loggedIn: boolean;
    productSlug: string;
}) {
    const router = useRouter();
    const [qty, setQty] = useState(1);
    const [inputs, setInputs] = useState<Record<string, string>>({});
    const [accept, setAccept] = useState(info.rules.length === 0);
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();
    // key ของการกดซื้อรอบนี้ → เปลี่ยนเมื่อแก้จำนวน/ข้อมูล (ถือเป็นคำสั่งใหม่)
    const key = useRef<string | null>(null);
    const [chosen, setMethod] = useState<Method | null>(null); // null = ลูกค้ายังไม่ได้เลือกเอง
    const [cardOpen, setCardOpen] = useState(false);
    // จำนวนสูงสุด: ของที่มี (ผู้ให้บริการ = ไม่จำกัด) · โควตาตัวแทนที่เหลือ · ครั้งละไม่เกิน 10
    const quota = info.my?.quota_left ?? null;
    // ยอดคงเหลือสด: ดึงทุก 10 วินาที + ตอนกลับมาที่แท็บ (premiumStock → API /premium/products/:id)
    const live = useQuery({
        queryKey: ["premium-stock", info.product_id],
        queryFn: async () => {
            const r = await premiumStock(info.product_id);
            return r.ok ? r.data : null;
        },
        refetchInterval: 10_000,
        refetchOnWindowFocus: true,
    });
    const now = live.data?.find((x) => x.variant_id === info.variant_id);
    const available = now ? now.available : info.available;
    const waiting = now?.waiting ?? info.waiting;
    const preorder = info.sale_type === "preorder";
    const lead =
        info.lead_days_min != null || info.lead_days_max != null
            ? [info.lead_days_min, info.lead_days_max].filter((d) => d != null).join("–") + " วัน"
            : null;
    // พรีออเดอร์สั่งได้แม้ของหมด · พร้อมส่งได้เท่าที่มีของ
    const max = Math.max(0, Math.min(10, preorder ? 10 : (available ?? 10), quota ?? 10));
    // พรีออเดอร์ที่จะได้ของทันที = ไม่มีคิวและของพอ ไม่งั้นเข้าคิว
    const queued = preorder && available !== null && (waiting > 0 || available < qty);
    const soldOut = !preorder && available !== null && available <= 0;
    const reseller = info.my?.tier === "reseller";
    // ราคาจริงของคนนี้ (หลังราคาตัวแทน/ส่วนลด VIP) · ยังไม่ล็อกอิน = ราคาปลีก
    const price = info.my?.final_unit_satang ?? unitPrice;
    const total = price * qty;
    const pay = usePayMethod({ total, balance: loggedIn ? balance : null });
    // เงินในกระเป๋าไม่พอและสแกนจ่ายได้ = เลือกพร้อมเพย์ให้เลย เหมือนหน้าซื้ออื่น
    const method: Method = chosen ?? (pay.ready && pay.short ? "promptpay" : "wallet");
    const short = method === "wallet" && balance !== null && balance < total;
    // ช่องทางที่เลือกได้ (บัตรต้องมี public key ของ Omise ที่หน้าเว็บด้วย)
    const methods: Method[] = [
        "wallet",
        ...(pay.ready || info.direct?.promptpay ? (["promptpay"] as const) : []),
        ...(info.direct?.card && OMISE_PUBLIC_KEY ? (["card"] as const) : []),
    ];

    if (qty > Math.max(1, max)) setQty(Math.max(1, max));
    const change = (fn: () => void) => {
        key.current = null;
        setError(null);
        fn();
    };

    function check() {
        setError(null);
        for (const f of info.buyer_fields)
            if (f.required && !inputs[f.key]?.trim()) {
                setError(`กรุณากรอก${f.label}`);
                return false;
            }
        if (!accept) {
            setError("กรุณายอมรับเงื่อนไขก่อนซื้อ");
            return false;
        }
        return true;
    }

    /**
     * จ่ายตรง QR/บัตร → API /premium/buy-direct
     *   QR = ไปหน้า /payment?order= (แสดง QR + ตรวจสถานะเอง) · บัตร 3DS = ไปหน้ายืนยันของธนาคาร · จ่ายแล้ว = หน้าคำสั่งซื้อ
     */
    function payDirect(cardToken?: string) {
        key.current ??= crypto.randomUUID();
        start(async () => {
            const res = await premiumBuyDirect({
                variant_id: info.variant_id,
                quantity: qty,
                inputs,
                idempotency_key: key.current!,
                method: method === "card" ? "card" : "promptpay",
                card_token: cardToken,
            });
            if (!res.ok) {
                key.current = null;
                setError(res.message);
                toast.error(res.message);
                void live.refetch();
                router.refresh();
                return;
            }
            const next = res.data.next;
            if (next.type === "redirect") window.location.assign(next.url);
            else if (next.type === "qr") router.push(`/payment?order=${res.data.order_id}`);
            else {
                toast.success("ชำระเงินสำเร็จ");
                celebrate("purchase", res.data.order_id);
                router.push(`/account/orders/${res.data.order_id}`);
            }
        });
    }

    async function buy() {
        if (!check()) return;
        if (
            queued &&
            !(await confirm({
                title: "สั่งพรีออเดอร์?",
                description: `ชำระเต็มจำนวน ${formatTHB(total)} แล้วรอคิว${waiting ? ` (ตอนนี้มีคิวรอ ${waiting} รายการ)` : ""} · ร้านเติมของแล้วระบบส่งให้ตามลำดับที่ชำระ${lead ? ` ภายในประมาณ ${lead}` : ""} · รอนานขอคืนเป็นยอดเงินในเว็บได้`,
            }))
        )
            return;
        if (method === "card") return setCardOpen(true);
        // สแกนจ่าย: เงินเข้ากระเป๋าแล้วซื้อให้ทันที ของหมดระหว่างจ่าย = เงินอยู่ในกระเป๋า (ใช้แทน QR จ่ายตรงเมื่อร้านเปิดไว้)
        if (method === "promptpay" && pay.ready)
            return start(async () => {
                const problem = await pay.scan("premium", { variant_id: info.variant_id, quantity: qty, inputs });
                if (!problem) return;
                setError(problem);
                void live.refetch();
            });
        if (method === "promptpay") return payDirect();
        key.current ??= crypto.randomUUID();
        start(async () => {
            const res = await premiumBuy({
                variant_id: info.variant_id,
                quantity: qty,
                inputs,
                idempotency_key: key.current!,
            });
            if (!res.ok) {
                // ไม่สำเร็จ = ไม่ถูกหักเงิน (ของไม่พอ/เงินไม่พอ) → ให้กดใหม่ด้วย key ใหม่
                key.current = null;
                setError(res.message);
                if (res.code === "insufficient_balance")
                    toast.error(res.message, {
                        action: { label: "เติมเงิน", onClick: () => router.push("/account/wallet") },
                    });
                else toast.error(res.message);
                void live.refetch(); // ของหมดระหว่างกด → ปุ่มเปลี่ยนเป็น "สินค้าหมด" ทันที
                router.refresh();
                return;
            }
            if (res.data.queue_position)
                toast.success(`สั่งพรีออเดอร์แล้ว คุณอยู่คิวที่ ${res.data.queue_position}`, {
                    description: "ระบบส่งข้อมูลให้อัตโนมัติเมื่อร้านเติมของ",
                });
            else toast.success(res.data.existing ? "คำสั่งซื้อนี้สำเร็จแล้ว" : "ซื้อสำเร็จ รับข้อมูลได้ทันที");
            celebrate("purchase", res.data.order_id);
            router.push(`/account/orders/${res.data.order_id}`);
            router.refresh(); // ยอดเงินบนแถบเมนูเปลี่ยนทันที
        });
    }

    if (!loggedIn)
        return (
            <Link
                href={`/login?next=${encodeURIComponent(`/products/${productSlug}`)}`}
                className="rounded-full bg-primary px-5 py-3 text-center text-primary-foreground"
            >
                เข้าสู่ระบบเพื่อซื้อด้วยยอดเงิน
            </Link>
        );

    return (
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground" role="status">
                    {available === null ? (
                        "ระบบออกโค้ดให้อัตโนมัติหลังชำระ"
                    ) : preorder ? (
                        <>
                            <span className="rounded-full bg-pastel-lavender px-2 py-0.5 text-xs font-medium text-accent-foreground">
                                พรีออเดอร์{lead ? ` · ได้รับภายใน ${lead}` : ""}
                            </span>
                            {waiting > 0 ? `มีคิวรอ ${waiting} รายการ` : available > 0 ? `มีของ ${available} ที่ ส่งทันที` : "รอของเข้า"}
                        </>
                    ) : available > 0 ? (
                        <>
                            <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">พร้อมส่ง</span>
                            เหลือ {available} ที่
                        </>
                    ) : (
                        <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">สินค้าหมด</span>
                    )}
                    {quota !== null && <span className="text-primary">· โควตาตัวแทนเหลือ {quota}</span>}
                </span>
                <div className="flex items-center gap-2" aria-label="จำนวน">
                    <Button
                        variant="ghost"
                        size="sm"
                        aria-label="ลดจำนวน"
                        disabled={qty <= 1}
                        onClick={() => change(() => setQty((q) => q - 1))}
                    >
                        <Minus aria-hidden="true" />
                    </Button>
                    <span className="w-8 text-center font-medium tabular-nums">{qty}</span>
                    <Button
                        variant="ghost"
                        size="sm"
                        aria-label="เพิ่มจำนวน"
                        disabled={qty >= max}
                        onClick={() => change(() => setQty((q) => q + 1))}
                    >
                        <Plus aria-hidden="true" />
                    </Button>
                </div>
            </div>

            {info.delivers.length > 0 && (
                <p className="text-sm text-muted-foreground">
                    ได้รับ: {info.delivers.map((d) => d.label).join(" · ")}
                    {info.claim_days ? ` · แจ้งเคลมได้ ${info.claim_days} วัน` : ""}
                </p>
            )}

            {info.buyer_fields.map((f) => (
                <label key={f.key} className="flex flex-col gap-1 text-sm">
                    {f.label}
                    {f.required && <span className="text-destructive"> *</span>}
                    <Input
                        type={f.kind === "email" ? "email" : "text"}
                        maxLength={500}
                        value={inputs[f.key] ?? ""}
                        onChange={(e) => change(() => setInputs((s) => ({ ...s, [f.key]: e.target.value })))}
                    />
                </label>
            ))}

            {info.rules.length > 0 && (
                <details className="rounded-xl bg-muted/50 p-3 text-sm" open>
                    <summary className="cursor-pointer font-medium">เงื่อนไขก่อนซื้อ</summary>
                    <ol className="mt-2 flex flex-col gap-2">
                        {info.rules.map((r, i) => (
                            <li key={i}>
                                <b>{r.title}</b>
                                <p className="whitespace-pre-line text-muted-foreground">{r.body}</p>
                            </li>
                        ))}
                    </ol>
                    <label className="mt-3 flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={accept}
                            onChange={(e) => setAccept(e.target.checked)}
                            className="size-4 accent-primary"
                        />
                        ยอมรับเงื่อนไข
                    </label>
                </details>
            )}

            {methods.length > 1 && (
                <fieldset className="flex flex-col gap-2 text-sm">
                    <legend className="mb-1 font-medium">ชำระด้วย</legend>
                    <div className="flex flex-wrap gap-2">
                        {methods.map((m) => (
                            <label
                                key={m}
                                className={
                                    "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 " +
                                    (method === m ? "border-primary bg-primary/10 text-primary" : "border-border")
                                }
                            >
                                <input
                                    type="radio"
                                    name={`pay-${info.variant_id}`}
                                    className="sr-only"
                                    checked={method === m}
                                    onChange={() => change(() => setMethod(m))}
                                />
                                {m === "wallet" ? (
                                    <Wallet className="size-4" aria-hidden="true" />
                                ) : m === "promptpay" ? (
                                    <QrCode className="size-4" aria-hidden="true" />
                                ) : (
                                    <CreditCard className="size-4" aria-hidden="true" />
                                )}
                                {m === "wallet" ? "ยอดเงินในเว็บ" : m === "promptpay" ? "QR พร้อมเพย์" : "บัตรเครดิต/เดบิต"}
                            </label>
                        ))}
                    </div>
                    {method !== "wallet" && (
                        <p className="text-xs text-muted-foreground">
                            {method === "promptpay" && pay.ready
                                ? "ส่งของทันทีเมื่อเงินเข้า · ถ้าสั่งซื้อไม่สำเร็จ เงินเข้ากระเป๋าและแจ้งเตือนให้ทราบ"
                                : "ตัดสต๊อกเมื่อเงินเข้า · ถ้าของหมดระหว่างจ่าย ทีมงานส่งให้เมื่อเติมของ หรือคืนเป็นยอดเงินในเว็บ"}
                        </p>
                    )}
                </fieldset>
            )}

            <dl className="grid grid-cols-2 gap-y-1 text-sm">
                {reseller && (
                    <>
                        <dt className="text-muted-foreground">ราคาตัวแทน</dt>
                        <dd className="text-right">{formatTHB(price)} / ชิ้น</dd>
                    </>
                )}
                <dt className="text-muted-foreground">ราคารวม</dt>
                <dd className="text-right font-semibold">{formatTHB(total)}</dd>
                {balance !== null && method === "wallet" && (
                    <>
                        <dt className="text-muted-foreground">ยอดเงินในเว็บ</dt>
                        <dd className={short ? "text-right text-destructive" : "text-right"}>{formatTHB(balance)}</dd>
                    </>
                )}
            </dl>
            {!info.my && <p className="text-xs text-muted-foreground">สมาชิก VIP ได้ส่วนลดอัตโนมัติตอนตัดเงิน</p>}

            <FieldError>{error}</FieldError>
            {/* ยอดเงินอาจพอหลังหักส่วนลด VIP → ให้กดซื้อได้เสมอ API ตรวจเงินจริง */}
            {short && (
                <p className="text-sm text-warning">
                    ยอดเงินอาจไม่พอ{" "}
                    <Link href="/account/wallet" className="text-primary underline">
                        เติมเงิน
                    </Link>
                    {pay.ready && " หรือเลือก QR พร้อมเพย์ด้านบน"}
                </p>
            )}
            <Button size="lg" loading={pending} disabled={max < 1 || soldOut} onClick={buy}>
                {soldOut ? "สินค้าหมด" : pending ? null : method === "wallet" ? (
                    <Wallet aria-hidden="true" />
                ) : method === "promptpay" ? (
                    <QrCode aria-hidden="true" />
                ) : (
                    <CreditCard aria-hidden="true" />
                )}
                {soldOut
                    ? null
                    : queued
                      ? "สั่งพรีออเดอร์ (ชำระเต็มจำนวน)"
                      : method === "wallet"
                        ? "ซื้อทันทีด้วยยอดเงิน"
                        : method === "promptpay"
                          ? "สร้าง QR ชำระเงิน"
                          : "ชำระด้วยบัตร"}
            </Button>
            <CardTokenForm
                open={cardOpen}
                onOpenChange={setCardOpen}
                amountLabel={formatTHB(total)}
                onToken={(token) => {
                    setCardOpen(false);
                    payDirect(token);
                }}
            />
        </div>
    );
}
