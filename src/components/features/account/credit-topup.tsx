"use client";

import { useQuery } from "@tanstack/react-query";
import { Gift, History, Landmark, QrCode, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { quoteTopup, startOnlineTopup } from "@/app/actions/account";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/overlay";
import type { PaymentAccount } from "@/lib/banks";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import type { CreditRules } from "@api/modules/wallet/credit-rules";

import { CreditSummary, type CreditQuote } from "./credit-summary";
import WalletGiftTopup from "./wallet-gift-topup";
import WalletOnlineTopup from "./wallet-online-topup";
import WalletTopup from "./wallet-topup";

const channels = [
    { id: "promptpay", label: "PromptPay QR", description: "สแกนจ่ายผ่านแอปธนาคาร", action: "สร้าง QR ชำระเงิน", icon: QrCode },
    { id: "bank", label: "โอนธนาคารและแนบสลิป", description: "โอนเข้าบัญชีบริษัท แล้วส่งสลิปตรวจยอด", action: "โอนและแนบสลิป", icon: Landmark },
    { id: "gift", label: "TrueMoney Wallet (อั่งเปา)", description: "วางลิงก์ที่แชร์จากแอป TrueMoney", action: "เติมเงินด้วยอั่งเปา", icon: Gift },
] as const;
type Method = (typeof channels)[number]["id"];
const plum = "w-full bg-[#60245e] text-white hover:bg-[#4c1b4b]";

export default function CreditTopup({ enabled, rules, balance, accounts, slipNote, initialCharge, basePath }: {
    enabled: Record<Method, boolean>; rules: CreditRules; balance: number; accounts: PaymentAccount[];
    slipNote?: string; initialCharge?: string; basePath: string;
}) {
    const router = useRouter();
    const visible = channels.filter(({ id }) => enabled[id]);
    const [chosen, setChosen] = useState<Method>();
    const channel = visible.find(({ id }) => id === chosen) ?? visible[0];
    const method = channel?.id;
    const [amount, setAmount] = useState(() => String((rules.presets[0] ?? rules.min_satang) / 100));
    const satang = /^\d+(?:\.\d{1,2})?$/.test(amount.trim()) ? Math.round(Number(amount) * 100) : 0;
    const [debouncedAmount, setDebouncedAmount] = useState(satang);
    const [dialog, setDialog] = useState<"bank" | "gift">();
    const [bankQuote, setBankQuote] = useState<CreditQuote>();
    const [chargeId, setChargeId] = useState(initialCharge);
    const [pending, start] = useTransition();
    const [problem, setProblem] = useState("");
    const request = useRef<{ amount: number; id: string } | null>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedAmount(satang), 250);
        return () => window.clearTimeout(timer);
    }, [satang]);

    const quote = useQuery({
        queryKey: ["credit-quote", method, debouncedAmount],
        enabled: Boolean(method && method !== "gift" && debouncedAmount >= rules.min_satang && debouncedAmount <= rules.max_satang),
        queryFn: async () => {
            if (!method || method === "gift") throw new Error("กรุณาเลือกช่องทาง");
            const result = await quoteTopup(method, debouncedAmount);
            if (!result.ok) throw new Error(result.message);
            return result.data;
        },
        retry: false,
    });

    function open() {
        setProblem("");
        if (method === "gift") { setDialog("gift"); return; }
        if (!quote.data || quote.data.amount_satang !== satang) return;
        if (method === "bank") { setBankQuote(quote.data); setDialog("bank"); return; }
        if (method !== "promptpay") return;
        const expected = quote.data;
        if (request.current?.amount !== satang) request.current = { amount: satang, id: crypto.randomUUID() };
        const request_id = request.current.id;
        start(async () => {
            const result = await startOnlineTopup({ method, amount_satang: satang, request_id, expected_fee_satang: expected.fee_satang });
            if (!result.ok) { setProblem(result.message); void quote.refetch(); return; }
            request.current = null;
            setChargeId(result.data.id);
            router.refresh();
        });
    }

    function closeCharge() {
        setChargeId(undefined);
        if (initialCharge) router.replace(basePath, { scroll: false });
    }

    return (
        <section className="space-y-5 rounded-3xl border border-border bg-card p-4 sm:p-6">
            <h1 className="text-3xl">เติมเครดิต</h1>
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-primary/15 bg-primary/8 p-4">
                <Wallet className="size-7 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1"><p className="text-sm text-muted-foreground">เครดิตคงเหลือ</p><p className="font-display text-2xl tabular-nums">{formatTHB(balance)}</p></div>
                <Link href="/account/wallet" className={buttonVariants({ variant: "outline", size: "sm" })}><History aria-hidden="true" />ประวัติการเติมเงิน</Link>
            </div>
            {method && method !== "gift" && <fieldset disabled={pending} className="space-y-2">
                <legend className="mb-2 font-display text-lg">เลือกจำนวนเงิน</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {rules.presets.map((value) => <Button key={value} type="button" variant={satang === value ? "soft" : "outline"} aria-pressed={satang === value} onClick={() => { setAmount(String(value / 100)); setProblem(""); }}>{formatTHB(value)}</Button>)}
                </div>
                <label className="grid gap-1.5 text-sm">หรือกรอกยอดเอง (บาท)
                    <Input type="number" step="0.01" inputMode="decimal" min={rules.min_satang / 100} max={rules.max_satang / 100} value={amount} onChange={(e) => { setAmount(e.target.value); setProblem(""); }} />
                </label>
                <p className="text-xs text-muted-foreground">{formatTHB(rules.min_satang)} – {formatTHB(rules.max_satang)} ต่อรายการ</p>
            </fieldset>}
            {visible.length > 0 ? <fieldset className="space-y-2" disabled={pending}>
                <legend className="mb-2 font-display text-lg">เลือกช่องทางการชำระเงิน</legend>
                {visible.map(({ id, label, description, icon: Icon }) => <label key={id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 focus-within:ring-2 focus-within:ring-ring", method === id && "border-primary bg-primary/8")}>
                    <Icon className="size-6 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1"><span className="block font-medium">{label}</span><span className="text-xs text-muted-foreground">{description}</span></span>
                    <input type="radio" name="credit-method" value={id} checked={method === id} onChange={() => { setChosen(id); setProblem(""); }} className="size-4 accent-primary" />
                </label>)}
            </fieldset> : <p className="text-sm text-muted-foreground">ยังไม่มีช่องทางเติมเงินที่เปิดใช้งาน</p>}
            {method !== "gift" && quote.data?.amount_satang === satang && <CreditSummary quote={quote.data} />}
            {method === "gift" && <p className="rounded-xl bg-primary/8 p-3 text-sm">โหมดทดสอบ · ค่าธรรมเนียม {rules.gift_fee_bps / 100}% คำนวณเมื่ออ่านยอดในซอง</p>}
            {(problem || (method !== "gift" && quote.error?.message)) && <p role="alert" className="text-sm text-destructive">{problem || quote.error?.message}</p>}
            {channel && <Button onClick={open} loading={pending} disabled={method !== "gift" && quote.data?.amount_satang !== satang} className={plum}>{channel.action}</Button>}

            <Modal open={dialog === "bank"} onOpenChange={(open) => { if (!open) setDialog(undefined); }} title="โอนธนาคารและแนบสลิป" className="bg-card!">
                {bankQuote && <WalletTopup accounts={accounts} slipNote={slipNote} quote={bankQuote} />}
            </Modal>
            <Modal open={dialog === "gift"} onOpenChange={(open) => { if (!open) setDialog(undefined); }} title={<span className="flex items-center gap-2"><Gift className="size-6 rounded-md bg-amber-100 p-1 text-rose-800" aria-hidden="true" />TrueMoney Wallet (อั่งเปา)</span>} className="bg-card!">
                <WalletGiftTopup feeBps={rules.gift_fee_bps} />
            </Modal>
            <Modal open={Boolean(chargeId)} onOpenChange={(open) => { if (!open) closeCharge(); }} title="สถานะรายการเติมเครดิต" className="bg-card!">
                {chargeId && <WalletOnlineTopup key={chargeId} charge={chargeId} embedded choosePath={basePath} />}
            </Modal>
        </section>
    );
}
