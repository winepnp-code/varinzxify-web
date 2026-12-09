"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";

/** ปุ่มบันทึกเอกสารเป็น PDF ผ่านหน้าต่างพิมพ์ของเบราว์เซอร์ (เลือก "บันทึกเป็น PDF") — ใช้ในหน้า /account/tax-invoices/[id] */
export function PrintButton({ label = "ดาวน์โหลด PDF" }: { label?: string }) {
    return (
        <Button type="button" onClick={() => window.print()}>
            <Download aria-hidden="true" />
            {label}
        </Button>
    );
}
