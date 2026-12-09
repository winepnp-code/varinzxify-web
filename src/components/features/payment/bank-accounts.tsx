"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { BankBadge } from "@/components/ui/bank-badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { BANKS, formatAccountNo, type PaymentAccount } from "@/lib/banks";

/** คัดลอกข้อความลงคลิปบอร์ด + แจ้งผลด้วย toast (ใช้กับเลขบัญชีและโน้ตสลิป) */
function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <Button
            type="button"
            variant={copied ? "soft" : "default"}
            size="sm"
            aria-label={label}
            onClick={async () => {
                try {
                    await navigator.clipboard.writeText(text);
                    setCopied(true);
                    toast.success(done);
                    setTimeout(() => setCopied(false), 2000);
                } catch {
                    toast.error("คัดลอกไม่ได้ กรุณากดค้างที่ข้อความแล้วคัดลอกเอง");
                }
            }}
        >
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? "คัดลอกแล้ว" : "คัดลอก"}
        </Button>
    );
}

/**
 * รายการบัญชีรับโอน + โน้ตกำกับสลิป พร้อมปุ่มคัดลอก
 * ใช้ในหน้าชำระเงิน (payment-status.tsx) และตัวอย่างในหลังบ้าน (admin/payment-info-editor.tsx)
 */
export default function BankAccounts({
    accounts,
    slipNote,
}: {
    accounts: PaymentAccount[];
    /** ข้อความโน้ตที่ประกอบแล้ว (รวมเลขคำสั่งซื้อ) · ว่าง = ไม่แสดง */
    slipNote?: string;
}) {
    if (!accounts.length && !slipNote) return null;
    return (
        <div className="flex flex-col gap-3">
            {accounts.map((a, i) => {
                const digits = a.account_no.replace(/\D/g, "");
                return (
                    <div key={`${a.bank}-${digits}-${i}`} className="flex flex-col gap-1 rounded-xl bg-muted/50 p-3">
                        <div className="flex items-center gap-3">
                            <BankBadge bank={a.bank} />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs text-muted-foreground">
                                    {BANKS[a.bank]?.name ?? "ธนาคาร"} · {a.account_name}
                                </p>
                                <p className="select-all break-all font-medium tabular-nums tracking-wide">
                                    {formatAccountNo(digits, a.bank)}
                                </p>
                            </div>
                            <CopyButton
                                text={digits}
                                label={`คัดลอกเลข ${BANKS[a.bank]?.name ?? ""}`}
                                done={a.bank === "truemoney" ? "คัดลอกเลข TrueMoney แล้ว" : "คัดลอกเลขบัญชีแล้ว"}
                            />
                        </div>
                        {a.note && <p className="ps-13 text-xs text-muted-foreground">{a.note}</p>}
                    </div>
                );
            })}
            {slipNote && (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-border p-3">
                    <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">โน้ตใส่ตอนโอน (ช่องบันทึกช่วยจำ)</p>
                        <p className="break-words text-sm">{slipNote}</p>
                    </div>
                    <CopyButton text={slipNote} label="คัดลอกโน้ตสลิป" done="คัดลอกโน้ตแล้ว วางในช่องบันทึกตอนโอนได้เลย" />
                </div>
            )}
        </div>
    );
}

/** ประกอบโน้ตสลิป: ข้อความที่แอดมินตั้ง + เลขคำสั่งซื้อ (ถ้าเปิดไว้) */
export function buildSlipNote(note: string | undefined, withOrderNo: boolean | undefined, orderNo: string) {
    const base = (note ?? "").trim();
    if (!base) return "";
    return withOrderNo === false ? base : `${base} ${orderNo}`;
}
