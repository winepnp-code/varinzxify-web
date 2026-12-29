"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { requestTopupUpload, submitTopup } from "@/app/actions/account";
import BankAccounts from "@/components/features/payment/bank-accounts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import type { PaymentAccount } from "@/lib/banks";
import { shrinkSlip } from "@/lib/image-compress";
import { getBrowserClient } from "@/lib/supabase/client";
import { formatTHB } from "@/lib/validators";

import { CreditSummary, type CreditQuote } from "./credit-summary";

const TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX = 5 * 1024 * 1024;
const QUICK = [100, 300, 500, 1000];

/** เติมเงิน: โอนตามยอด → แนบสลิป → รอแอดมินอนุมัติ (ยอดเข้ากระเป๋าอัตโนมัติเมื่ออนุมัติ) */
export default function WalletTopup({ accounts, slipNote, quote, presets = QUICK, minBaht = 5 }: {
    accounts: PaymentAccount[]; slipNote?: string; quote?: CreditQuote; presets?: number[]; minBaht?: number;
}) {
    const router = useRouter();
    const fileInput = useRef<HTMLInputElement>(null);
    const [amount, setAmount] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const upload = useRef<{ file: File; path: string; requestId: string } | null>(null);

    useEffect(() => {
        if (!file) { setPreview(null); return; }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    async function send() {
        const baht = quote ? quote.amount_satang / 100 : Number(amount);
        // มีสรุปยอดแล้ว = API ตรวจขั้นต่ำให้แล้ว · ขั้นต่ำมาจากค่าที่ร้านตั้ง (methods.rules)
        if (!Number.isFinite(baht) || (!quote && baht < minBaht)) return setError(`เติมขั้นต่ำ ${minBaht} บาท`);
        if (baht > 100_000) return setError("เติมได้สูงสุด 100,000 บาทต่อครั้ง");
        if (!file) return setError("กรุณาแนบสลิปการโอน");
        if (!TYPES.includes(file.type)) return setError("รองรับเฉพาะ PNG, JPG, WEBP");
        if (file.size > MAX) return setError("ไฟล์ต้องไม่เกิน 5MB");
        setError(null);
        setBusy(true);
        try {
            // ปัญหาฝั่งระบบ (ขอลิงก์อัปโหลด/อัปโหลด/บันทึก) แจ้งเป็น toast; ส่วนกรอกผิดข้างบนแสดงใต้ฟอร์ม
            if (upload.current?.file !== file) {
                // ย่อสลิปก่อนส่ง (เหมือนหน้าจ่ายคำสั่งซื้อ) ไฟล์เล็กลงมาก
                const slip = await shrinkSlip(file);
                const signed = await requestTopupUpload(slip.type);
                if (!signed.ok) return void toast.error(signed.message);
                const { error: upErr } = await getBrowserClient()
                    .storage.from("payment-slips")
                    .uploadToSignedUrl(signed.data.path, signed.data.token, slip.body, { contentType: slip.type });
                if (upErr) return void toast.error("อัปโหลดสลิปไม่สำเร็จ กรุณาลองใหม่");
                upload.current = { file, path: signed.data.path, requestId: crypto.randomUUID() };
            }
            const res = await submitTopup({ amount_satang: Math.round(baht * 100), storage_path: upload.current.path,
                request_id: upload.current.requestId, expected_fee_satang: quote?.fee_satang });
            if (!res.ok) return void toast.error(res.message);
            toast.success("ส่งรายการเติมเงินแล้ว", { description: "รอแอดมินตรวจสอบสักครู่" });
            setDone(`รอตรวจสอบ · เลขรายการ ${res.data.id}`);
            upload.current = null;
            setAmount("");
            setFile(null);
            if (fileInput.current) fileInput.current.value = "";
            router.refresh();
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className={quote ? "space-y-4" : "rounded-2xl border border-border bg-card p-5"}>
            {quote ? <p className="rounded-xl bg-pastel-pink px-4 py-3 text-center font-display text-3xl text-foreground">{formatTHB(quote.amount_satang)}</p> :
                <h2 className="mb-1 text-lg">โอนเงินแล้วแนบสลิป</h2>}
            <p className="mb-4 text-sm text-muted-foreground">เลือกบัญชีรับเงินด้านล่าง แล้วส่งสลิปให้ทีมงานตรวจสอบ</p>
            <div className="mb-4">
                <BankAccounts accounts={accounts} slipNote={slipNote} />
            </div>
            <div className="flex flex-col gap-3">
                {!quote && <div className="flex flex-col gap-2">
                    <Label htmlFor="topup-amount">จำนวนเงินที่โอน (บาท)</Label>
                    <div className="flex flex-wrap gap-2">
                        {presets.map((q) => (
                            <button
                                key={q}
                                type="button"
                                onClick={() => setAmount(String(q))}
                                className="rounded-full border border-border px-4 py-1.5 text-sm transition hover:border-primary hover:text-primary aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                                aria-pressed={amount === String(q)}
                            >
                                ฿{q.toLocaleString("th-TH")}
                            </button>
                        ))}
                    </div>
                    <Input
                        id="topup-amount"
                        type="number"
                        inputMode="decimal"
                        min={minBaht}
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="เช่น 500"
                    />
                </div>}
                <div className="flex flex-col gap-2">
                    <Label htmlFor="topup-slip" className="grid min-h-16 cursor-pointer place-items-center gap-1 rounded-xl border border-dashed border-primary/55 bg-primary/5 p-3 text-primary">
                        <Upload className="size-5" aria-hidden="true" /> {file ? "เปลี่ยนรูปสลิป" : "เลือกรูปสลิป"}
                    </Label>
                    <input
                        id="topup-slip"
                        ref={fileInput}
                        type="file"
                        accept={TYPES.join(",")}
                        onChange={(e) => {
                            const selected = e.target.files?.[0];
                            if (!selected) return;
                            if (!TYPES.includes(selected.type) || selected.size > MAX) {
                                e.target.value = "";
                                setFile(null);
                                setError("รองรับ PNG, JPG หรือ WEBP ขนาดไม่เกิน 5MB");
                                return;
                            }
                            setError(null);
                            setFile(selected);
                        }}
                        className="sr-only"
                    />
                    {/* Blob URL อยู่เฉพาะในเบราว์เซอร์ของผู้เลือกไฟล์ */}
                    {preview && <img src={preview} alt="ตัวอย่างสลิปที่เลือก" className="mx-auto max-h-56 rounded-lg object-contain" />}
                    <span className="text-xs text-muted-foreground">PNG / JPG / WEBP ไม่เกิน 5MB</span>
                </div>
                <FieldError>{error}</FieldError>
                {done && (
                    <p role="status" className="rounded-xl bg-pastel-mint p-3 text-sm text-success">
                        {done}
                    </p>
                )}
                {quote && <CreditSummary quote={quote} />}
                {!done && <Button type="button" onClick={send} loading={busy} className="bg-[#60245e] text-white hover:bg-[#4b1c4a]">
                    {busy ? null : <Upload aria-hidden="true" />}
                    ส่งสลิปเพื่อตรวจสอบ
                </Button>}
            </div>
        </section>
    );
}
