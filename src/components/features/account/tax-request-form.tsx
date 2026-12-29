"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { deleteTaxProfile, submitTaxRequest } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import { type TaxRequestInput, taxRequestInput } from "@/lib/validators/forms";

/** ใบเสร็จที่ขอใบกำกับได้ · auto = ยอดถึงขั้นต่ำ ออกให้ทันที (false = ทีมงานตรวจก่อน) */
type Topup = { id: string; amount_satang: number; created_at: string; label?: string; auto?: boolean };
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

const dateTH = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });

/**
 * ฟอร์มขอใบกำกับภาษีเต็มรูปจากใบเสร็จ (เติมเงินหรือคำสั่งซื้อที่จ่ายตรง)
 *   1) เลือกรายการ  2) เลือกข้อมูลภาษีที่บันทึกไว้ หรือกรอกใหม่  3) ดูตัวอย่าง  4) ส่งคำขอ → ยอดถึงขั้นต่ำออกทันที · ต่ำกว่านั้นทีมงานตรวจแล้วออกให้
 * ตรวจข้อมูลด้วย taxRequestInput (lib/validators/forms.ts — ชุดเดียวกับ API)
 * ส่ง → submitTaxRequest (app/actions/account.ts) → API POST /tax/requests (หรือ PATCH เมื่อแก้คำขอเดิม)
 * ใช้ใน: app/(main)/account/tax-invoices/page.tsx
 */
export default function TaxRequestForm({
    topups,
    profiles,
    defaultEmail,
    vatRate = 7,
    editing,
    onDone,
}: {
    topups: Topup[];
    profiles: TaxProfile[];
    defaultEmail: string;
    vatRate?: number;
    /** แก้คำขอที่แอดมินขอให้แก้ (ล็อกรายการเติมเงินเดิม) */
    editing?: { id: string; topup: Topup; values: Omit<TaxProfile, "id"> & { note: string | null } };
    onDone?: () => void;
}) {
    const router = useRouter();
    const [preview, setPreview] = useState<TaxRequestInput | null>(null);
    const [pending, start] = useTransition();
    const {
        register,
        handleSubmit,
        watch,
        reset,
        getValues,
        setValue,
        formState: { errors },
    } = useForm<TaxRequestInput>({
        resolver: zodResolver(taxRequestInput),
        defaultValues: editing
            ? { ...editing.values, topup_id: editing.topup.id, save_profile: false }
            : {
                  topup_id: topups[0]?.id,
                  buyer_type: "person",
                  branch_type: "head",
                  email: defaultEmail,
                  save_profile: true,
              },
    });
    const type = watch("buyer_type");
    const branch = watch("branch_type");
    const topupId = watch("topup_id");
    // บุคคลธรรมดาไม่มีสาขา: ล้างค่าในช่องที่ซ่อนไว้ ไม่งั้นติด error ที่ลูกค้ามองไม่เห็น
    useEffect(() => {
        if (type !== "person" || branch !== "branch") return;
        setValue("branch_type", "head");
        setValue("branch_no", "");
    }, [type, branch, setValue]);
    const chosen = editing?.topup ?? topups.find((t) => t.id === topupId);

    // เลือกข้อมูลภาษีที่บันทึกไว้ → เติมฟอร์มให้ (แก้ต่อได้)
    function applyProfile(p: TaxProfile) {
        const { id: _id, ...v } = p;
        reset({ ...getValues(), ...v, buyer_tax_id: v.buyer_tax_id ?? "", branch_no: v.branch_no ?? "", phone: v.phone ?? "", save_profile: false });
    }

    async function removeProfile(p: TaxProfile) {
        if (!(await confirm({ title: `ลบข้อมูลภาษี "${p.buyer_name}"?`, danger: true }))) return;
        const r = await deleteTaxProfile(p.id);
        toast.result(r, "ลบข้อมูลภาษีแล้ว");
        if (r.ok) router.refresh();
    }

    function send() {
        if (!preview) return;
        start(async () => {
            const r = await submitTaxRequest(preview, editing?.id);
            toast.result(r, editing
                    ? "บันทึกข้อมูลที่แก้ไขแล้ว"
                    : chosen?.auto === false
                      ? "ส่งคำขอแล้ว ทีมงานจะตรวจและออกใบกำกับภาษีให้"
                      : "ออกใบกำกับภาษีแล้ว ดาวน์โหลดได้จากรายการด้านล่าง");
            if (r.ok) {
                setPreview(null);
                onDone?.();
                router.refresh();
            }
        });
    }

    // ขั้นดูตัวอย่างก่อนส่ง: ยอดเงินมาจากรายการเติมเงินจริง (ระบบดึงให้ ลูกค้าแก้ไม่ได้)
    if (preview && chosen) {
        const vatBase = Math.round((chosen.amount_satang * 100) / (100 + vatRate));
        return (
            <div className="space-y-4">
                <h3 className="text-lg">ตรวจสอบข้อมูลก่อนส่งคำขอ</h3>
                <dl className="grid gap-x-6 gap-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm sm:grid-cols-[10rem_1fr]">
                    <dt className="text-muted-foreground">รายการ</dt>
                    <dd>
                        {formatTHB(chosen.amount_satang)} · {dateTH(chosen.created_at)}
                    </dd>
                    <dt className="text-muted-foreground">ประเภทผู้ขอ</dt>
                    <dd>{preview.buyer_type === "company" ? "นิติบุคคล" : "บุคคลธรรมดา"}</dd>
                    <dt className="text-muted-foreground">ชื่อ</dt>
                    <dd>{preview.buyer_name}</dd>
                    <dt className="text-muted-foreground">เลขประจำตัวผู้เสียภาษี</dt>
                    <dd className="tabular-nums">{preview.buyer_tax_id?.replace(/[\s-]/g, "") || "ไม่ระบุ"}</dd>
                    {preview.buyer_type === "company" && (
                        <>
                            <dt className="text-muted-foreground">สำนักงาน</dt>
                            <dd>{preview.branch_type === "branch" ? `สาขาที่ ${preview.branch_no}` : "สำนักงานใหญ่"}</dd>
                        </>
                    )}
                    <dt className="text-muted-foreground">ที่อยู่</dt>
                    <dd className="whitespace-pre-line">{preview.buyer_address}</dd>
                    <dt className="text-muted-foreground">อีเมลรับเอกสาร</dt>
                    <dd>{preview.email}</dd>
                    {preview.phone && (
                        <>
                            <dt className="text-muted-foreground">เบอร์โทรศัพท์</dt>
                            <dd>{preview.phone}</dd>
                        </>
                    )}
                    {preview.note && (
                        <>
                            <dt className="text-muted-foreground">หมายเหตุ</dt>
                            <dd>{preview.note}</dd>
                        </>
                    )}
                    <dt className="text-muted-foreground">ยอดโดยประมาณ</dt>
                    <dd className="tabular-nums">
                        มูลค่าก่อนภาษี {formatTHB(vatBase)} · VAT {vatRate}%{" "}
                        {formatTHB(chosen.amount_satang - vatBase)} · รวม{" "}
                        {formatTHB(chosen.amount_satang)}
                    </dd>
                </dl>
                <p className="text-xs text-muted-foreground">
                    ชื่อรายการในเอกสารระบบเลือกจากสินค้าที่ซื้อ ·{" "}
                    {chosen.auto === false
                        ? "ยอดนี้ทีมงานจะตรวจข้อมูลก่อนออกใบให้"
                        : "ระบบจะออกใบกำกับภาษีเมื่อยืนยันข้อมูล"}{" "}
                    · ออกแล้วใช้แทนใบเสร็จเดิม
                </p>
                <div className="flex flex-wrap gap-2">
                    <Button type="button" loading={pending} onClick={send}>
                        ยืนยันส่งคำขอ
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setPreview(null)} disabled={pending}>
                        กลับไปแก้ไข
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit((v) => setPreview(v as TaxRequestInput))} className="space-y-5" noValidate>
            {/* 1) รายการเติมเงิน */}
            {editing ? (
                <p className="text-sm">
                    รายการ <strong>{formatTHB(editing.topup.amount_satang)}</strong> ·{" "}
                    {dateTH(editing.topup.created_at)}
                </p>
            ) : (
                <fieldset className="space-y-2">
                    <legend className="mb-2 text-sm font-medium">เลือกรายการที่ชำระเงินแล้ว</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {topups.map((t) => (
                            <label
                                key={t.id}
                                className={cn(
                                    "flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-sm",
                                    topupId === t.id ? "border-primary ring-2 ring-primary/20" : "border-border",
                                )}
                            >
                                <input type="radio" value={t.id} {...register("topup_id")} className="accent-primary" />
                                <span>
                                    <strong className="block tabular-nums">{formatTHB(t.amount_satang)}</strong>
                                    <span className="block text-xs text-muted-foreground">
                                        {t.label ? `${t.label} · ` : ""}
                                        {dateTH(t.created_at)}
                                    </span>
                                    <span className={cn("text-xs", t.auto ? "text-success" : "text-warning")}>
                                        {t.auto ? "ออกให้ทันที" : "ทีมงานตรวจก่อนออกให้"}
                                    </span>
                                </span>
                            </label>
                        ))}
                    </div>
                    <FieldError>{errors.topup_id?.message}</FieldError>
                </fieldset>
            )}

            {/* 2) ข้อมูลภาษีที่บันทึกไว้ */}
            {profiles.length > 0 && (
                <div className="space-y-2">
                    <p className="text-sm font-medium">ใช้ข้อมูลที่บันทึกไว้</p>
                    <ul className="flex flex-wrap gap-2">
                        {profiles.map((p) => (
                            <li
                                key={p.id}
                                className="flex items-center rounded-full border border-border bg-card text-sm"
                            >
                                <button
                                    type="button"
                                    onClick={() => applyProfile(p)}
                                    className="rounded-s-full px-3 py-1.5 hover:bg-muted"
                                >
                                    {p.buyer_name}
                                    {p.buyer_tax_id && ` · ${p.buyer_tax_id.slice(-4).padStart(13, "•")}`}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => removeProfile(p)}
                                    aria-label={`ลบข้อมูลภาษี ${p.buyer_name}`}
                                    className="rounded-e-full px-2 py-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"
                                >
                                    ×
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* 3) ข้อมูลผู้ขอ */}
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
                <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="tx-note">หมายเหตุเพิ่มเติม (ไม่บังคับ)</Label>
                    <Input id="tx-note" {...register("note")} />
                </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register("save_profile")} className="accent-primary" />
                บันทึกข้อมูลนี้ไว้ใช้ครั้งถัดไป
            </label>
            <Button type="submit">ดูตัวอย่างก่อนส่ง</Button>
        </form>
    );
}
