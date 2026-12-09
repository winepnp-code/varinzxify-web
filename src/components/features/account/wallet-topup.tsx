"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { requestTopupUpload, submitTopup } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { getBrowserClient } from "@/lib/supabase/client";

const TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX = 5 * 1024 * 1024;
const QUICK = [100, 300, 500, 1000];

export type Bank = { bank_name: string; account_name: string; account_no: string; promptpay_id?: string };

/** เติมเงิน: โอนตามยอด → แนบสลิป → รอแอดมินอนุมัติ (ยอดเข้ากระเป๋าอัตโนมัติเมื่ออนุมัติ) */
export default function WalletTopup({ bank }: { bank: Bank }) {
    const router = useRouter();
    const [amount, setAmount] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);

    async function send() {
        const baht = Number(amount);
        if (!Number.isFinite(baht) || baht < 20) return setError("เติมขั้นต่ำ 20 บาท");
        if (baht > 100_000) return setError("เติมได้สูงสุด 100,000 บาทต่อครั้ง");
        if (!file) return setError("กรุณาแนบสลิปการโอน");
        if (!TYPES.includes(file.type)) return setError("รองรับเฉพาะ PNG, JPG, WEBP");
        if (file.size > MAX) return setError("ไฟล์ต้องไม่เกิน 5MB");
        setError(null);
        setBusy(true);
        try {
            // ปัญหาฝั่งระบบ (ขอลิงก์อัปโหลด/อัปโหลด/บันทึก) แจ้งเป็น toast; ส่วนกรอกผิดข้างบนแสดงใต้ฟอร์ม
            const signed = await requestTopupUpload(file.type);
            if (!signed.ok) return void toast.error(signed.message);
            const { error: upErr } = await getBrowserClient()
                .storage.from("payment-slips")
                .uploadToSignedUrl(signed.data.path, signed.data.token, file, { contentType: file.type });
            if (upErr) return void toast.error("อัปโหลดสลิปไม่สำเร็จ กรุณาลองใหม่");
            const res = await submitTopup({ amount_satang: Math.round(baht * 100), storage_path: signed.data.path });
            if (!res.ok) return void toast.error(res.message);
            toast.success("ส่งรายการเติมเงินแล้ว", { description: "รอแอดมินตรวจสอบสักครู่" });
            setDone(`ส่งรายการเติมเงิน ${baht.toLocaleString("th-TH")} บาทแล้ว รอแอดมินตรวจสอบสักครู่`);
            setAmount("");
            setFile(null);
            router.refresh();
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg">เติมเงินเข้ากระเป๋า</h2>
            <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-muted/50 p-4 text-sm">
                <dt className="text-muted-foreground">ธนาคาร</dt>
                <dd>{bank.bank_name}</dd>
                <dt className="text-muted-foreground">ชื่อบัญชี</dt>
                <dd>{bank.account_name}</dd>
                <dt className="text-muted-foreground">เลขบัญชี</dt>
                <dd className="font-medium tabular-nums">{bank.account_no}</dd>
                {bank.promptpay_id && (
                    <>
                        <dt className="text-muted-foreground">พร้อมเพย์</dt>
                        <dd className="font-medium tabular-nums">{bank.promptpay_id}</dd>
                    </>
                )}
            </dl>
            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                    <Label htmlFor="topup-amount">จำนวนเงินที่โอน (บาท)</Label>
                    <div className="flex flex-wrap gap-2">
                        {QUICK.map((q) => (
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
                        min={20}
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="เช่น 500"
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="topup-slip">สลิปการโอน</Label>
                    <input
                        id="topup-slip"
                        type="file"
                        accept={TYPES.join(",")}
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="text-sm file:me-3 file:rounded-full file:border-0 file:bg-secondary file:px-4 file:py-2 file:text-secondary-foreground"
                    />
                    <span className="text-xs text-muted-foreground">PNG / JPG / WEBP ไม่เกิน 5MB</span>
                </div>
                <FieldError>{error}</FieldError>
                {done && (
                    <p role="status" className="rounded-xl bg-pastel-mint p-3 text-sm text-success">
                        {done}
                    </p>
                )}
                <Button type="button" onClick={send} loading={busy}>
                    {busy ? null : <Upload aria-hidden="true" />}
                    ส่งรายการเติมเงิน
                </Button>
            </div>
        </section>
    );
}
