"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { orderGameTopup } from "@/app/actions/account";
import { PayMethodPicker, usePayMethod } from "@/components/features/scan-pay/pay-method";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

type RefKey = "ref1" | "ref2" | "ref3";

/** เลขอ้างอิงบิล: ตรงกับที่ API ตรวจ (game-topup.rules.ts checkBillInput) */
const BILL_REF = /^[0-9A-Za-z][0-9A-Za-z .\-/]{0,39}$/;

/**
 * ฟอร์มจ่ายบิล (หน้า /bills/[slug])
 *   กรอกเลขอ้างอิงตามช่องที่บิลกำหนด (ref1–ref3 จาก wePAY) + ยอดตามใบแจ้งหนี้ → ยืนยัน → หักยอดเงินทันที
 *   ยอดหัก = ยอดบิล + ค่าบริการ (ราคาแพ็กเกจ) · คูปองลดเฉพาะค่าบริการ ไม่ลด VIP (ฝั่ง API)
 * ส่ง → orderGameTopup (app/actions/account.ts) → API POST /game-topup/orders (bill_amount, bill_ref1-3)
 * สำเร็จ → /games/orders/[id] (ติดตามสถานะ · ไม่สำเร็จคืนเงินเข้ากระเป๋าอัตโนมัติ)
 */
export function BillPayForm({
    item,
    signedIn,
    balanceSatang,
}: {
    item: {
        slug: string;
        name: string;
        live: boolean;
        bill: { refs: { key: RefKey; name: string }[]; min: number; max: number; info: string } | null;
        packages: { variant_id: string; price_satang: number }[];
    };
    signedIn: boolean;
    balanceSatang: number | null;
}) {
    const router = useRouter();
    const pkg = item.packages[0] ?? null;
    const bill = item.bill;
    const [refs, setRefs] = useState<Record<RefKey, string>>({ ref1: "", ref2: "", ref3: "" });
    const [amount, setAmount] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();
    const key = useRef<string | null>(null); // กันกดซ้ำ: ใช้ key เดิมจนกว่าสั่งสำเร็จ

    const amountBaht = Number(amount);
    const amountSatang = Number.isFinite(amountBaht) ? Math.round(amountBaht * 100) : 0;
    const fee = pkg?.price_satang ?? 0;
    const total = amountSatang > 0 ? amountSatang + fee : null;
    const pay = usePayMethod({ total, balance: signedIn ? balanceSatang : null });
    const { short } = pay;

    if (!pkg || !bill)
        return (
            <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-muted-foreground">
                บิลนี้ยังไม่เปิดรับชำระ
            </p>
        );

    function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        for (const r of bill!.refs) {
            const v = refs[r.key].trim();
            if (!v) return setError(`กรุณากรอก ${r.name}`);
            if (!BILL_REF.test(v)) return setError(`${r.name} มีตัวอักษรที่ไม่รองรับ`);
        }
        if (!(amountSatang > 0) || amountBaht < bill!.min || amountBaht > bill!.max)
            return setError(`ยอดบิลต้องอยู่ระหว่าง ${formatTHB(bill!.min * 100)} – ${formatTHB(bill!.max * 100)}`);
        start(async () => {
            const ok = await confirm({
                title: `จ่ายบิล ${item.name}?`,
                description: `${bill!.refs.map((r) => `${r.name}: ${refs[r.key].trim()}`).join(" · ")} — ${pay.method === "scan" ? "สแกนจ่ายพร้อมเพย์" : "หักจากยอดเงิน"} ${formatTHB(total!)} (ยอดบิล ${formatTHB(amountSatang)} + ค่าบริการ ${formatTHB(fee)}) · ตรวจเลขอ้างอิงให้ถูก จ่ายผิดบัญชีแล้วเรียกคืนไม่ได้`,
                confirmText: "ยืนยันจ่ายบิล",
            });
            if (!ok) return;
            const order = {
                variant_id: pkg!.variant_id,
                bill_amount: amountSatang / 100,
                ...Object.fromEntries(bill!.refs.map((x) => [`bill_${x.key}`, refs[x.key].trim()])),
            };
            if (pay.method === "scan") {
                const problem = await pay.scan("game", order);
                if (problem) setError(problem);
                return;
            }
            key.current ??= crypto.randomUUID();
            const r = await orderGameTopup({ ...order, idempotency_key: key.current });
            if (!r.ok) {
                if (r.code !== "rate_limited") key.current = null;
                setError(r.message);
                toast.error(r.message);
                return;
            }
            key.current = null;
            toast.success("ชำระเงินแล้ว กำลังส่งรายการจ่ายบิล");
            celebrate("purchase", r.data.order_id);
            router.push(`/games/orders/${r.data.order_id}`);
        });
    }

    return (
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <section className="space-y-4 rounded-2xl border border-border bg-card p-4" aria-labelledby="bill-title">
                <h2 id="bill-title" className="text-lg font-medium">
                    1. ข้อมูลตามใบแจ้งหนี้
                </h2>
                {bill.refs.map((r) => (
                    <div key={r.key} className="space-y-1.5">
                        <Label htmlFor={`bill-${r.key}`}>{r.name}</Label>
                        <Input
                            id={`bill-${r.key}`}
                            value={refs[r.key]}
                            onChange={(e) => setRefs((s) => ({ ...s, [r.key]: e.target.value }))}
                            autoComplete="off"
                            maxLength={40}
                        />
                    </div>
                ))}
                <div className="space-y-1.5">
                    <Label htmlFor="bill-amount">ยอดเงินตามบิล (บาท)</Label>
                    <Input
                        id="bill-amount"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min={bill.min}
                        max={bill.max}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        aria-describedby="bill-amount-hint"
                    />
                    <p id="bill-amount-hint" className="text-xs text-muted-foreground">
                        รับ {formatTHB(bill.min * 100)} – {formatTHB(bill.max * 100)} · กรอกให้ตรงกับใบแจ้งหนี้
                    </p>
                </div>
                {bill.info && <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">{bill.info}</p>}
            </section>

            <aside className="space-y-4 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-24 lg:self-start">
                <h2 className="text-lg font-medium">2. สรุปยอด</h2>
                <dl className="space-y-1 text-sm">
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">ยอดบิล</dt>
                        <dd>{amountSatang > 0 ? formatTHB(amountSatang) : "-"}</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">ค่าบริการ</dt>
                        <dd>{formatTHB(fee)}</dd>
                    </div>
                    <div className="flex justify-between border-t border-border pt-2">
                        <dt className="text-muted-foreground">ยอดชำระ</dt>
                        <dd className="font-semibold">{total !== null ? formatTHB(total) : "-"}</dd>
                    </div>
                    {balanceSatang !== null && (
                        <div className="flex justify-between">
                            <dt className="text-muted-foreground">ยอดเงินในกระเป๋า</dt>
                            <dd className={short ? "text-destructive" : undefined}>{formatTHB(balanceSatang)}</dd>
                        </div>
                    )}
                </dl>
                {item.live && signedIn && <PayMethodPicker pay={pay} disabled={pending} />}
                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}
                {!item.live ? (
                    <p className="rounded-xl bg-pastel-peach px-3 py-2 text-sm text-warning">เปิดให้จ่ายบิลเร็ว ๆ นี้</p>
                ) : !signedIn ? (
                    <Link href={`/login?next=/bills/${item.slug}`} className={cn(buttonVariants(), "w-full")}>
                        เข้าสู่ระบบเพื่อจ่ายบิล
                    </Link>
                ) : short && pay.method === "wallet" ? (
                    <Link href="/topup" className={cn(buttonVariants(), "w-full")}>
                        ยอดเงินไม่พอ · เติมเงิน
                    </Link>
                ) : (
                    <Button type="submit" className="w-full" loading={pending}>
                        {pay.method === "scan" ? "สร้าง QR สแกนจ่าย" : "จ่ายบิลเลย"}
                    </Button>
                )}
                <p className="text-xs text-muted-foreground">
                    ระบบส่งรายการให้ผู้ให้บริการทันที · จ่ายไม่สำเร็จ คืนเงินเข้ากระเป๋าอัตโนมัติ · เก็บหน้าคำสั่งซื้อไว้เป็นหลักฐาน
                </p>
            </aside>
        </form>
    );
}
