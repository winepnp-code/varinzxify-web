"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";

/**
 * ปุ่มคัดลอกข้อความลงคลิปบอร์ด + แจ้งผลด้วย toast
 * ใช้ที่: เลขบัญชี/โน้ตสลิป (payment/bank-accounts.tsx) · ลิงก์ชวนเพื่อน (app/(main)/account/page.tsx)
 */
export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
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
