"use client";

import { Check, Copy } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";

/**
 * ปุ่มคัดลอกข้อความลงคลิปบอร์ด + แจ้งผลด้วย toast
 * ใช้ที่: เลขบัญชี/โน้ตสลิป (payment/bank-accounts.tsx) · ลิงก์ชวนเพื่อน (app/(main)/account/page.tsx)
 * children = ข้อความบนปุ่ม (ไม่ใส่ = "คัดลอก") เช่น ลิงก์แชร์ชุดในห้องลองสวม Discord
 */
export function CopyButton({ text, label, done, children, variant = "default", className }: {
    text: string; label: string; done: string; children?: ReactNode; variant?: "default" | "outline"; className?: string;
}) {
    const [copied, setCopied] = useState(false);
    return (
        <Button
            type="button"
            variant={copied ? "soft" : variant}
            size="sm"
            className={className}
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
            {copied ? <Check aria-hidden="true" /> : children ? null : <Copy aria-hidden="true" />}
            {copied ? "คัดลอกแล้ว" : (children ?? "คัดลอก")}
        </Button>
    );
}
