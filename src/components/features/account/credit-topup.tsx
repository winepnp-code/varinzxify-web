"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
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

export default function CreditTopup({ enabled, rules, balance, accounts, slipNote, initialCharge, basePath, canConfigure }: {
    enabled: Record<Method, boolean>; rules: CreditRules; balance: number; accounts: PaymentAccount[];
    slipNote?: string; initialCharge?: string; basePath: string; canConfigure?: boolean;
}) {
    const router = useRouter();
    const queryClient = useQueryClient();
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
    const validAmount = satang >= rules.min_satang && satang <= rules.max_satang;

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedAmount(satang), 250);
        return () => window.clearTimeout(timer);
    }, [satang]);

    const needsQuote = Boolean(method && method !== "gift" && validAmount && satang === debouncedAmount);
    const quote = useQuery({
        queryKey: ["credit-quote", method, debouncedAmount],
        enabled: needsQuote,
        queryFn: async () => {
            if (!method || method === "gift") throw new Error("กรุณาเลือกช่องทาง");
            const result = await quoteTopup(method, debouncedAmount);
            if (!result.ok) throw new Error(result.message);
            return result.data;
        },
        retry: false,
    });
    const currentQuote = needsQuote && !quote.isError && quote.data?.amount_satang === satang ? quote.data : undefined;
    const issue = problem || (needsQuote && quote.error?.message);

    function open() {
        setProblem("");
        if (method === "gift") { setDialog("gift"); return; }
        if (pending || !currentQuote) return;
        if (method === "bank") { setBankQuote(currentQuote); setDialog("bank"); return; }
        if (method !== "promptpay") return;
        if (request.current?.amount !== satang) request.current = { amount: satang, id: crypto.randomUUID() };
        const request_id = request.current.id;
        start(async () => {
            try {
                const result = await startOnlineTopup({ method, amount_satang: satang, request_id, expected_fee_satang: currentQuote.fee_satang });
                if (!result.ok) { setProblem(result.message); void quote.refetch(); return; }
                // ใช้ QR ที่ API ส่งกลับทันที ไม่ต้องรอตรวจยอดกับผู้ให้บริการอีกรอบ
                queryClient.setQueryData(["wallet-topup", result.data.id], result.data);
                request.current = null;
                setChargeId(result.data.id);
                router.refresh();
            } catch {
                // เก็บ request_id เดิมไว้กรณีการเชื่อมต่อขาดหลังสร้างรายการ
                setProblem("เชื่อมต่อไม่สำเร็จ กรุณาลองสร้าง QR อีกครั้งด้วยยอดเดิม");
            }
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
                {/* min-w-32: จอแคบให้ปุ่มประวัติปัดลงบรรทัดใหม่ แทนการบีบคำ "เครดิตคงเหลือ" จนแตกทีละคำ */}
                <div className="min-w-32 flex-1"><p className="text-sm text-muted-foreground">เครดิตคงเหลือ</p><p className="font-display text-2xl tabular-nums">{formatTHB(balance)}</p></div>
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
                <p className={cn("text-xs", validAmount ? "text-muted-foreground" : "text-destructive")}>
                    กรอกยอด {formatTHB(rules.min_satang)} – {formatTHB(rules.max_satang)} ต่อรายการ ทศนิยมไม่เกิน 2 ตำแหน่ง
                </p>
            </fieldset>}
            {visible.length > 0 ? <fieldset className="space-y-2" disabled={pending}>
                <legend className="mb-2 font-display text-lg">เลือกช่องทางการชำระเงิน</legend>
                {visible.map(({ id, label, description, icon: Icon }) => <label key={id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 focus-within:ring-2 focus-within:ring-ring", method === id && "border-primary bg-primary/8")}>
                    <Icon className="size-6 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1"><span className="block font-medium">{label}</span><span className="text-xs text-muted-foreground">{description}</span></span>
                    <input type="radio" name="credit-method" value={id} checked={method === id} onChange={() => { setChosen(id); setProblem(""); }} className="size-4 accent-primary" />
                </label>)}
            </fieldset> : (
                <div className="space-y-3 rounded-xl border border-border p-4 text-sm">
                    <p className="font-medium">ยังไม่สามารถสร้าง QR เติมเงินได้ในขณะนี้</p>
                    <p className="text-muted-foreground">หากชำระเงินแล้ว ให้ตรวจสอบรายการเดิมในประวัติการเติมเงินก่อนทำรายการใหม่</p>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button variant="outline" loading={pending} onClick={() => start(() => router.refresh())}>ตรวจสอบช่องทางอีกครั้ง</Button>
                        {canConfigure && <Link href="/admin/settings/payment_info" className="text-primary hover:underline">ตรวจการตั้งค่า QR เติมเครดิต</Link>}
                    </div>
                </div>
            )}
            {issue && <p role="alert" className="text-sm text-destructive">{issue}</p>}
            {needsQuote && quote.isError && (
                <Button variant="outline" loading={quote.isFetching} onClick={() => void quote.refetch()}>ขอสรุปยอดอีกครั้ง</Button>
            )}
            {currentQuote && <CreditSummary quote={currentQuote} />}
            {method === "gift" && <p className="rounded-xl bg-primary/8 p-3 text-sm">โหมดทดสอบ · ค่าธรรมเนียม {rules.gift_fee_bps / 100}% คำนวณเมื่ออ่านยอดในซอง</p>}
            {channel && <Button onClick={open} loading={pending || quote.isFetching} disabled={method !== "gift" && !currentQuote} className={plum}>{channel.action}</Button>}

            <Modal open={dialog === "bank"} onOpenChange={(open) => { if (!open) setDialog(undefined); }} title="โอนธนาคารและแนบสลิป" className="bg-card!">
                {bankQuote && <WalletTopup accounts={accounts} slipNote={slipNote} quote={bankQuote} />}
            </Modal>
            <Modal open={dialog === "gift"} onOpenChange={(open) => { if (!open) setDialog(undefined); }} title={<span className="flex items-center gap-2"><Gift className="size-6 rounded-md bg-amber-100 p-1 text-rose-800" aria-hidden="true" />TrueMoney Wallet (อั่งเปา)</span>} className="bg-card!">
                <WalletGiftTopup feeBps={rules.gift_fee_bps} />
            </Modal>
            <Modal open={Boolean(chargeId)} onOpenChange={(open) => { if (!open) closeCharge(); }} title="สถานะรายการเติมเครดิต" className="bg-card!">
                {chargeId && <WalletOnlineTopup key={chargeId} charge={chargeId} embedded onChoose={closeCharge} />}
            </Modal>
        </section>
    );
}
