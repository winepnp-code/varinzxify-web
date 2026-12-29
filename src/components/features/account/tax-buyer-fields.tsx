"use client";

import { useEffect } from "react";
import type { UseFormReturn } from "react-hook-form";

import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { TaxProfileInput } from "@/lib/validators/forms";

/** ข้อมูลผู้ซื้อที่ลูกค้าบันทึกไว้ (ตาราง tax_profiles ← API /tax/profiles) */
export type TaxProfile = {
    id: string;
    buyer_type: "person" | "company";
    buyer_name: string;
    buyer_tax_id: string | null;
    branch_type: "head" | "branch";
    branch_no: string | null;
    buyer_address: string;
    email: string;
    phone: string | null;
};

/** ชุดที่บันทึกไว้ → ค่าในฟอร์ม (null เป็นช่องว่าง) */
export const profileValues = (p: Omit<TaxProfile, "id">): TaxProfileInput => ({
    buyer_type: p.buyer_type,
    buyer_name: p.buyer_name,
    buyer_tax_id: p.buyer_tax_id ?? "",
    branch_type: p.branch_type,
    branch_no: p.branch_no ?? "",
    buyer_address: p.buyer_address,
    email: p.email,
    phone: p.phone ?? "",
});

/**
 * ช่องกรอกข้อมูลผู้ซื้อในใบกำกับภาษี
 * ใช้ใน: tax-request-form.tsx (ขอใบกำกับ) และ tax-profiles.tsx (หน้าข้อมูลส่วนตัว)
 */
export function TaxBuyerFields({ form }: { form: UseFormReturn<TaxProfileInput> }) {
    const {
        register,
        watch,
        setValue,
        formState: { errors },
    } = form;
    const type = watch("buyer_type");
    const branch = watch("branch_type");
    // บุคคลธรรมดาไม่มีสาขา: ล้างค่าในช่องที่ซ่อนไว้ ไม่งั้นติด error ที่ลูกค้ามองไม่เห็น
    useEffect(() => {
        if (type !== "person" || branch !== "branch") return;
        setValue("branch_type", "head");
        setValue("branch_no", "");
    }, [type, branch, setValue]);

    return (
        <>
            <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">ประเภทผู้ขอ</legend>
                <div className="flex gap-4 text-sm">
                    <label className="flex items-center gap-2">
                        <input type="radio" value="person" {...register("buyer_type")} className="accent-primary" />
                        บุคคลธรรมดา
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="radio" value="company" {...register("buyer_type")} className="accent-primary" />
                        นิติบุคคล
                    </label>
                </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="tx-name">{type === "company" ? "ชื่อบริษัท" : "ชื่อ–นามสกุล"}</Label>
                    <Input
                        id="tx-name"
                        autoComplete={type === "company" ? "organization" : "name"}
                        {...register("buyer_name")}
                    />
                    <FieldError>{errors.buyer_name?.message}</FieldError>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="tx-id">
                        เลขประจำตัวผู้เสียภาษี (13 หลัก){type === "person" && " · ไม่บังคับ"}
                    </Label>
                    <Input id="tx-id" inputMode="numeric" {...register("buyer_tax_id")} />
                    <FieldError>{errors.buyer_tax_id?.message}</FieldError>
                </div>
                <div className={cn("space-y-2", type === "person" && "hidden")}>
                    <Label htmlFor="tx-branch">สำนักงาน</Label>
                    <div className="flex gap-2">
                        <select
                            id="tx-branch"
                            {...register("branch_type")}
                            className="h-12 flex-1 rounded-md border border-input bg-card px-3"
                        >
                            <option value="head">สำนักงานใหญ่</option>
                            <option value="branch">สาขา</option>
                        </select>
                        {branch === "branch" && (
                            <Input
                                aria-label="เลขที่สาขา"
                                placeholder="00001"
                                inputMode="numeric"
                                maxLength={5}
                                className="w-28"
                                {...register("branch_no")}
                            />
                        )}
                    </div>
                    <FieldError>{errors.branch_no?.message}</FieldError>
                </div>
                <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="tx-addr">ที่อยู่สำหรับออกใบกำกับภาษี</Label>
                    <Textarea id="tx-addr" rows={3} autoComplete="street-address" {...register("buyer_address")} />
                    <FieldError>{errors.buyer_address?.message}</FieldError>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="tx-email">อีเมลสำหรับรับเอกสาร</Label>
                    <Input id="tx-email" type="email" autoComplete="email" {...register("email")} />
                    <FieldError>{errors.email?.message}</FieldError>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="tx-phone">เบอร์โทรศัพท์ (ไม่บังคับ)</Label>
                    <Input id="tx-phone" type="tel" autoComplete="tel" {...register("phone")} />
                    <FieldError>{errors.phone?.message}</FieldError>
                </div>
            </div>
        </>
    );
}
