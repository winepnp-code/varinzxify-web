"use client";

import { ClipboardPaste } from "lucide-react";
import { useState, useTransition } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { previewGiftTopup, submitGiftTopup } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { CreditSummary, type CreditQuote } from "./credit-summary";

export default function WalletGiftTopup({ feeBps = 290 }: { feeBps?: number }) {
    const [pending, start] = useTransition();
    const [giftUrl, setGiftUrl] = useState("");
    const [quote, setQuote] = useState<CreditQuote>();
    const [receipt, setReceipt] = useState<string>();
    const [error, setError] = useState("");

    function changeLink(value: string) {
        setGiftUrl(value);
        setQuote(undefined);
        setError("");
    }

    return (
        <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            if (pending || receipt) return;
            setError("");
            start(async () => {
                const result = quote ? await submitGiftTopup(giftUrl.trim(), quote.fee_satang) : await previewGiftTopup(giftUrl.trim());
                if (!result.ok) { setQuote(undefined); setError(result.message); return; }
                setQuote(result.data);
                if (result.data.id) {
                    setReceipt(result.data.id);
                    celebrate("topup", result.data.id);
                }
            });
        }}>
            <p className="rounded-xl bg-pastel-pink p-3 text-sm text-foreground">โหมดทดสอบ · ค่าธรรมเนียม {feeBps / 100}% หักจากยอดในซอง</p>
            {!receipt && <>
                <label htmlFor="wallet-gift-url" className="block text-sm font-medium">ลิงก์อั่งเปา</label>
                <div className="flex gap-2">
                    <Input id="wallet-gift-url" type="url" placeholder="วางลิงก์ที่แชร์จากแอป TrueMoney" maxLength={256} value={giftUrl} onChange={(event) => changeLink(event.target.value)} disabled={pending} autoComplete="off" required />
                    <Button type="button" variant="outline" disabled={pending} onClick={async () => {
                        try { changeLink(await navigator.clipboard.readText()); }
                        catch { setError("แตะช่องลิงก์แล้วเลือกวางจากคลิปบอร์ด"); }
                    }}><ClipboardPaste aria-hidden="true" />วางลิงก์</Button>
                </div>
            </>}
            {quote && <CreditSummary quote={quote} />}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {receipt ? <p role="status" className="break-all text-sm text-success">เติมเครดิตสำเร็จ · เลขรายการ {receipt}</p> : (
                <Button type="submit" loading={pending} className="w-full bg-[#60245e] text-white hover:bg-[#4b1c4a]">
                    {quote ? "ยืนยันเติมเงิน" : "ตรวจสอบลิงก์"}
                </Button>
            )}
        </form>
    );
}
