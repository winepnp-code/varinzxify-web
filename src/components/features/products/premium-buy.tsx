"use client";

import { CreditCard, Minus, Plus, QrCode, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { premiumBuy, premiumBuyDirect } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators";

import CardTokenForm, { OMISE_PUBLIC_KEY } from "./card-token-form";

/** ข้อมูลก่อนซื้อของแพ็กเกจพรีเมียม ← API GET /premium/products/:id (ไม่มีค่าความลับ) */
export interface PremiumInfo {
    variant_id: string;
    /** null = ผู้ให้บริการออกโค้ดให้ (ไม่ใช้สต๊อกร้าน) */
    available: number | null;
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
    const [method, setMethod] = useState<Method>("wallet");
    const [cardOpen, setCardOpen] = useState(false);
    // จำนวนสูงสุด: ของที่มี (ผู้ให้บริการ = ไม่จำกัด) · โควตาตัวแทนที่เหลือ · ครั้งละไม่เกิน 10
    const quota = info.my?.quota_left ?? null;
    const max = Math.max(0, Math.min(10, info.available ?? 10, quota ?? 10));
    const reseller = info.my?.tier === "reseller";
    // ราคาจริงของคนนี้ (หลังราคาตัวแทน/ส่วนลด VIP) · ยังไม่ล็อกอิน = ราคาปลีก
    const price = info.my?.final_unit_satang ?? unitPrice;
    const total = price * qty;
    const short = method === "wallet" && balance !== null && balance < total;
    // ช่องทางที่เลือกได้ (บัตรต้องมี public key ของ Omise ที่หน้าเว็บด้วย)
    const methods: Method[] = [
        "wallet",
        ...(info.direct?.promptpay ? (["promptpay"] as const) : []),
        ...(info.direct?.card && OMISE_PUBLIC_KEY ? (["card"] as const) : []),
    ];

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
                router.refresh();
                return;
            }
            const next = res.data.next;
            if (next.type === "redirect") window.location.assign(next.url);
            else if (next.type === "qr") router.push(`/payment?order=${res.data.order_id}`);
            else {
                toast.success("ชำระเงินสำเร็จ");
                router.push(`/account/orders/${res.data.order_id}`);
            }
        });
    }

    function buy() {
        if (!check()) return;
        if (method === "card") return setCardOpen(true);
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
                router.refresh(); // อัปเดตจำนวนคงเหลือ
                return;
            }
            toast.success(res.data.existing ? "คำสั่งซื้อนี้สำเร็จแล้ว" : "ซื้อสำเร็จ รับข้อมูลได้ทันที");
            router.push(`/account/orders/${res.data.order_id}`);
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
                <span className="text-sm text-muted-foreground">
                    {info.available === null
                        ? "ระบบออกโค้ดให้อัตโนมัติหลังชำระ"
                        : info.available > 0
                          ? `พร้อมส่งทันที ${info.available} ที่`
                          : "สินค้าหมด"}
                    {quota !== null && <span className="ml-2 text-primary">· โควตาตัวแทนเหลือ {quota}</span>}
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
                            ตัดสต๊อกเมื่อเงินเข้า · ถ้าของหมดระหว่างจ่าย ทีมงานส่งให้เมื่อเติมของ หรือคืนเป็นยอดเงินในเว็บ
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
                </p>
            )}
            <Button size="lg" loading={pending} disabled={max < 1} onClick={buy}>
                {pending ? null : method === "wallet" ? (
                    <Wallet aria-hidden="true" />
                ) : method === "promptpay" ? (
                    <QrCode aria-hidden="true" />
                ) : (
                    <CreditCard aria-hidden="true" />
                )}
                {method === "wallet" ? "ซื้อทันทีด้วยยอดเงิน" : method === "promptpay" ? "สร้าง QR ชำระเงิน" : "ชำระด้วยบัตร"}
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
