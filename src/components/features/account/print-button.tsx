"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

/** ปุ่มพิมพ์เอกสารผ่านหน้าต่างพิมพ์ของเบราว์เซอร์ — ใช้ในหน้า /account/tax-invoices/[id] (PDF ต้นฉบับใช้ปุ่มดาวน์โหลดแยก) */
export function PrintButton({ label = "พิมพ์", variant = "default" }: { label?: string; variant?: "default" | "soft" }) {
    return (
        <Button type="button" variant={variant} onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            {label}
        </Button>
    );
}
