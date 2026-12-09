"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { requestTaxInvoice } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { type TaxInvoiceRequest, taxInvoiceRequest } from "@/lib/validators/forms";

/** ลูกค้าขอใบกำกับภาษีเองจากคำสั่งซื้อที่ชำระแล้ว → ระบบออกเลขที่และส่งเข้าอีเมลทันที */
export default function TaxInvoiceForm({ orderId, defaultEmail }: { orderId: string; defaultEmail: string }) {
    const [done, setDone] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<TaxInvoiceRequest>({
        resolver: zodResolver(taxInvoiceRequest),
        defaultValues: { order_id: orderId, email: defaultEmail, buyer_branch: "สำนักงานใหญ่" },
    });
    if (done)
        return (
            <p role="status" className="rounded-xl bg-pastel-mint p-4 text-sm text-success">
                {done}
            </p>
        );
    return (
        <details className="rounded-xl border border-border bg-card p-4">
            <summary className="cursor-pointer font-medium">ขอใบกำกับภาษี</summary>
            <form
                noValidate
                className="mt-4 grid gap-3 sm:grid-cols-2"
                onSubmit={handleSubmit(async (data) => {
                    const res = await requestTaxInvoice(data);
                    // สำเร็จ → แทนฟอร์มด้วยข้อความเลขที่ใบกำกับ (ถาวร) + toast, ไม่สำเร็จ → toast
                    if (res.ok) {
                        toast.success("ออกใบกำกับภาษีแล้ว", { description: `ส่งไปที่ ${res.data.email}` });
                        setDone(`ออกใบกำกับภาษีเลขที่ ${res.data.invoice_no} แล้ว ส่งไปที่ ${res.data.email}`);
                    } else toast.error(res.message);
                })}
            >
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="buyer_name">ชื่อบุคคล / นิติบุคคล</Label>
                    <Input id="buyer_name" {...register("buyer_name")} />
                    <FieldError>{errors.buyer_name?.message}</FieldError>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="buyer_tax_id">เลขประจำตัวผู้เสียภาษี</Label>
                    <Input id="buyer_tax_id" inputMode="numeric" {...register("buyer_tax_id")} />
                    <FieldError>{errors.buyer_tax_id?.message}</FieldError>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="buyer_branch">สาขา</Label>
                    <Input id="buyer_branch" {...register("buyer_branch")} />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="buyer_address">ที่อยู่</Label>
                    <Textarea id="buyer_address" rows={3} {...register("buyer_address")} />
                    <FieldError>{errors.buyer_address?.message}</FieldError>
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="inv_email">ส่งไปที่อีเมล</Label>
                    <Input id="inv_email" type="email" {...register("email")} />
                    <FieldError>{errors.email?.message}</FieldError>
                </div>
                <Button type="submit" className="w-fit" loading={isSubmitting}>
                    ออกใบกำกับภาษีและส่งอีเมล
                </Button>
            </form>
        </details>
    );
}
