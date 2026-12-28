"use client";

import { CheckCircle2, CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { switchCreditQr } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import type { CreditRules } from "@api/modules/wallet/credit-rules";

type Provider = CreditRules["qr_provider"];
export type QrOption = {
    key: Provider;
    label: string;
    hint: string;
    /** สิ่งที่ยังขาด (ว่าง = คีย์พร้อม) · มีค่า = ยังสลับมาใช้ไม่ได้ */
    issues: string[];
    /** หัวข้อในหน้านี้ที่ใช้ใส่คีย์ */
    anchor?: string;
};

/**
 * เลือกผู้ให้บริการ QR เติมเครดิตด้วยปุ่มเดียว (หน้า /admin/money)
 *   สลับ/บันทึกชื่อผู้รับ → switchCreditQr (app/actions/admin.ts) → API PUT /admin/settings/payment_info
 *   ready = QR ที่บันทึกไว้เปิดให้ลูกค้าใช้ได้จริงไหม (API /wallet เดียวกับหน้าเติมเงิน) · undefined = ตรวจไม่ได้
 */
export default function QrSwitch({ options, active, receiver, promptpay, ready }: {
    options: QrOption[];
    active: Provider;
    receiver: string;
    promptpay: boolean;
    ready?: boolean;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [name, setName] = useState(receiver);
    const current = options.find((o) => o.key === active);
    const missing = [
        ...(promptpay ? [] : ["ยังไม่ได้เปิด PromptPay QR (ติ๊กเปิดในหัวข้อช่องทางและบัญชีรับเงิน)"]),
        ...(active !== "omise" && !receiver ? ["ยังไม่ได้บันทึกชื่อผู้รับเงิน"] : []),
        ...(current?.issues ?? []),
    ];

    function save(option: QrOption) {
        const switching = option.key !== active;
        if (option.key !== "omise" && !name.trim())
            return void toast.error("กรอกชื่อผู้รับเงินตามบัญชีร้านก่อน ลูกค้าจะเห็นชื่อนี้คู่กับ QR");
        start(async () => {
            if (
                switching &&
                !(await confirm({
                    title: `สลับ QR เติมเครดิตไปใช้ ${option.label}?`,
                    description: `QR ใหม่ทุกใบจะออกผ่าน ${option.label} ทันที ส่วน QR ที่ออกไปแล้วยังตรวจกับผู้ให้บริการเดิม`,
                    confirmText: "สลับเลย",
                }))
            )
                return;
            const r = await switchCreditQr(option.key, name);
            if (toast.result(r, switching ? `สลับไปใช้ ${option.label} แล้ว` : "บันทึกชื่อผู้รับแล้ว")) router.refresh();
        });
    }

    return (
        <section id="qr" aria-labelledby="qr-title" className="scroll-mt-24 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
                <h2 id="qr-title" className="me-auto text-base font-semibold">เลือกผู้ให้บริการ QR เติมเครดิต</h2>
                <Badge tone={ready ? "mint" : "peach"}>
                    {ready === undefined ? "ตรวจสถานะไม่ได้" : ready ? "ลูกค้าใช้ได้แล้ว" : "ยังไม่พร้อมใช้งาน"}
                </Badge>
            </div>

            <ul className="grid gap-3 md:grid-cols-3">
                {options.map((o) => {
                    const on = o.key === active;
                    return (
                        <li
                            key={o.key}
                            className={`flex flex-col gap-3 rounded-2xl border p-4 ${on ? "border-primary bg-primary/8 ring-1 ring-primary" : "border-border"}`}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <h3 className="font-display text-lg font-semibold leading-snug">{o.label}</h3>
                                {on && <Badge tone="mint">ใช้อยู่</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground">{o.hint}</p>
                            {o.issues.length > 0 ? (
                                <ul className="space-y-1 text-xs text-warning">
                                    {o.issues.map((issue) => (
                                        <li key={issue} className="flex gap-1.5">
                                            <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> {issue}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                o.key !== "omise" && (
                                    <p className="flex gap-1.5 text-xs text-success">
                                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> คีย์พร้อมใช้
                                    </p>
                                )
                            )}
                            <div className="mt-auto">
                                {!on && o.issues.length === 0 ? (
                                    <Button type="button" size="sm" className="w-full" loading={pending} onClick={() => save(o)}>
                                        สลับมาใช้ {o.label}
                                    </Button>
                                ) : (
                                    o.anchor && (
                                        <a href={o.anchor} className="text-sm text-primary hover:underline">
                                            {o.issues.length > 0 ? "ไปใส่คีย์ ↓" : "ดูคีย์ ↓"}
                                        </a>
                                    )
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>

            {ready === false && missing.length > 0 && (
                <div role="status" className="rounded-xl bg-pastel-peach p-3 text-sm text-warning">
                    <p className="font-medium">ต้องทำก่อนลูกค้าจะเห็น QR</p>
                    <ul className="list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
                </div>
            )}

            {current && (
                <form
                    className="flex flex-wrap items-end gap-3 border-t border-border pt-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save(current);
                    }}
                >
                    <label className="grid min-w-0 flex-1 basis-64 gap-1.5 text-sm">
                        ชื่อผู้รับเงินที่ลูกค้าเห็นคู่กับ QR (ตรงกับบัญชีร้าน)
                        <Input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                    </label>
                    <Button type="submit" variant="outline" className="h-11" loading={pending} disabled={name.trim() === receiver}>
                        บันทึกชื่อผู้รับ
                    </Button>
                </form>
            )}
        </section>
    );
}
