"use client";

import { useState, useTransition } from "react";

import { allowLateTaxRequest } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";

/**
 * เปิดให้ตัวแทนจำหน่ายขอใบกำกับภาษีย้อนหลังเป็นรายใบ (พ้นเดือนที่จ่ายแล้ว) — ใช้ที่ /admin/tax
 * ตัวแทนจะเห็นใบเสร็จนั้นในหน้าขอใบกำกับอีกครั้ง → API allowLate (varinzxify-api/src/modules/invoices/tax.service.ts)
 */
export function TaxLateRequest() {
    const [no, setNo] = useState("");
    const [pending, start] = useTransition();
    async function submit() {
        const value = no.trim();
        if (!value) return toast.error("กรุณากรอกเลขที่ใบเสร็จ");
        if (!(await confirm({ title: `เปิดให้ขอย้อนหลังจากใบเสร็จ ${value}?`, description: "ตัวแทนจะขอใบกำกับจากใบเสร็จนี้ผ่านเว็บได้ แม้พ้นเดือนที่จ่ายแล้ว" }))) return;
        start(async () => {
            const r = await allowLateTaxRequest(value);
            toast.result(r, "เปิดให้ขอย้อนหลังแล้ว แจ้งตัวแทนให้ส่งคำขอได้เลย");
            if (r.ok) setNo("");
        });
    }
    return (
        <details className="mt-6 rounded-2xl border border-border bg-card p-4 text-sm">
            <summary className="cursor-pointer font-medium">เปิดให้ตัวแทนขอย้อนหลังเองผ่านเว็บ</summary>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <Input
                    value={no}
                    onChange={(e) => setNo(e.target.value)}
                    placeholder="เลขที่ใบเสร็จ เช่น RT-202612-0001"
                    aria-label="เลขที่ใบเสร็จ"
                    className="max-w-xs"
                />
                <Button size="sm" loading={pending} onClick={submit}>
                    เปิดให้ขอ
                </Button>
            </div>
        </details>
    );
}
