"use client";

import { Minus, Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { premiumBuy } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators";

/** ข้อมูลก่อนซื้อของแพ็กเกจพรีเมียม ← API GET /premium/products/:id (ไม่มีค่าความลับ) */
export interface PremiumInfo {
    variant_id: string;
    available: number;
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
    const max = Math.max(0, Math.min(10, info.available));
    const total = unitPrice * qty;
    const short = balance !== null && balance < total;

    const change = (fn: () => void) => {
        key.current = null;
        setError(null);
        fn();
    };

    function buy() {
        setError(null);
        for (const f of info.buyer_fields)
            if (f.required && !inputs[f.key]?.trim()) return setError(`กรุณากรอก${f.label}`);
        if (!accept) return setError("กรุณายอมรับเงื่อนไขก่อนซื้อ");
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
                    {info.available > 0 ? `พร้อมส่งทันที ${info.available} ที่` : "สินค้าหมด"}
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

            <dl className="grid grid-cols-2 gap-y-1 text-sm">
                <dt className="text-muted-foreground">ราคารวม</dt>
                <dd className="text-right font-semibold">{formatTHB(total)}</dd>
                {balance !== null && (
                    <>
                        <dt className="text-muted-foreground">ยอดเงินในเว็บ</dt>
                        <dd className={short ? "text-right text-destructive" : "text-right"}>{formatTHB(balance)}</dd>
                    </>
                )}
            </dl>
            <p className="text-xs text-muted-foreground">สมาชิก VIP ได้ส่วนลดอัตโนมัติตอนตัดเงิน</p>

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
                {pending ? null : <Wallet aria-hidden="true" />}
                ซื้อทันทีด้วยยอดเงิน
            </Button>
        </div>
    );
}
