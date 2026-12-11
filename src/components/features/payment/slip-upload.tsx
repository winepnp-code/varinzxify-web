"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ImageUp } from "lucide-react";
import { useEffect, useState } from "react";

import { requestSlipUpload, submitSlip } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { compressImage, fmtBytes, IMAGE_PRESETS } from "@/lib/image-compress";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX = 5 * 1024 * 1024;

/**
 * ย่อสลิปเป็น WebP ในเครื่องลูกค้าก่อนส่ง (ตัด EXIF ด้วย) → ประหยัดพื้นที่ storage และอัปโหลดเร็วขึ้น
 * ย่อไม่ได้ (เบราว์เซอร์เก่า) → ส่งไฟล์เดิมตามเพดาน 5MB · ตัวย่อรูปอยู่ที่ lib/image-compress.ts
 */
async function shrinkSlip(file: File): Promise<{ body: Blob; type: string; note: string | null }> {
    try {
        const out = await compressImage(file, IMAGE_PRESETS.slip);
        if (out.after < file.size && TYPES.includes(out.type))
            return {
                body: out.blob,
                type: out.type,
                note: `ย่อไฟล์จาก ${fmtBytes(out.before)} เหลือ ${fmtBytes(out.after)}`,
            };
    } catch {
        // ย่อไม่สำเร็จ: ใช้ไฟล์เดิม
    }
    return { body: file, type: file.type, note: null };
}

/** อัปโหลดสลิปไปที่ bucket ส่วนตัว → ระบบตรวจสลิปอัตโนมัติทันที (ผ่าน = ส่งของเลย) */
export default function SlipUpload({
    paymentId,
    amountSatang,
    orderId,
}: {
    paymentId: string;
    amountSatang: number;
    orderId: string;
}) {
    const qc = useQueryClient();
    const [file, setFile] = useState<File | null>(null);
    const [state, setState] = useState<"idle" | "uploading" | "done">("idle");
    const [result, setResult] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    // รูปตัวอย่างของสลิปที่เลือก (ให้ลูกค้าเช็กว่าเลือกถูกรูป) · คืนหน่วยความจำเมื่อเปลี่ยนรูป
    const [preview, setPreview] = useState<string | null>(null);
    useEffect(() => {
        if (!file) return setPreview(null);
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    async function upload() {
        if (!file) return setError("กรุณาเลือกไฟล์สลิป");
        if (!TYPES.includes(file.type)) return setError("รองรับเฉพาะ PNG, JPG, WEBP");
        // ไฟล์ใหญ่ได้ถึง 10MB เพราะจะถูกย่อก่อนส่ง (ส่งจริงต้องไม่เกิน 5MB)
        if (file.size > MAX * 2) return setError("ไฟล์ต้องไม่เกิน 10MB");
        setError(null);
        setState("uploading");
        // ปัญหาฝั่งระบบ → toast (ลองกดใหม่ได้เลย)
        const fail = (text: string) => {
            setState("idle");
            toast.error(text);
        };
        const slip = await shrinkSlip(file);
        if (slip.body.size > MAX) {
            setState("idle");
            return setError("ไฟล์ใหญ่เกิน 5MB และย่อไม่ได้ กรุณาแคปหน้าจอสลิปแล้วแนบใหม่");
        }
        if (slip.note) toast.info(slip.note);
        const signed = await requestSlipUpload({ payment_id: paymentId, content_type: slip.type });
        if (!signed.ok) return fail(signed.message);
        const { error: upErr } = await getBrowserClient()
            .storage.from("payment-slips")
            .uploadToSignedUrl(signed.data.path, signed.data.token, slip.body, { contentType: slip.type });
        if (upErr) return fail("อัปโหลดไม่สำเร็จ กรุณาลองใหม่");
        const res = await submitSlip({
            payment_id: paymentId,
            storage_path: signed.data.path,
            declared_amount_satang: amountSatang,
        });
        if (!res.ok) return fail(res.message);
        if (res.data.status === "rejected") {
            // สลิปไม่ผ่าน (อ่านไม่ได้/ซ้ำ/ไม่พบรายการ) → ให้แนบใหม่: แสดงเหตุผลค้างไว้ใต้ช่องแนบไฟล์ + toast
            setState("idle");
            setFile(null);
            toast.error("สลิปไม่ผ่านการตรวจ", { description: res.data.message });
            return setError(res.data.message);
        }
        toast.success("ส่งสลิปแล้ว", { description: res.data.message });
        setResult(res.data.message);
        setState("done");
        await qc.invalidateQueries({ queryKey: ["payment", orderId] });
    }

    if (state === "done")
        return (
            <p role="status" className="rounded-xl bg-pastel-mint p-4 text-sm text-success">
                {result}
            </p>
        );

    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor="slip">แนบสลิปการโอน</Label>
            {/* ปุ่มเลือกรูปภาษาไทยแทนปุ่ม "Choose File" ของเบราว์เซอร์ (input จริงซ่อนไว้ แต่ยังกดด้วยคีย์บอร์ดได้) */}
            <label
                className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-3 text-sm transition has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                    file ? "border-primary/40 bg-primary/5" : "border-border hover:border-primary/40 hover:bg-muted/40",
                )}
            >
                <input
                    id="slip"
                    type="file"
                    accept={TYPES.join(",")}
                    onChange={(e) => {
                        setFile(e.target.files?.[0] ?? null);
                        setError(null);
                    }}
                    className="sr-only"
                />
                {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- รูปจากเครื่องลูกค้า (blob:) ยังไม่ได้อัปโหลด
                    <img
                        src={preview}
                        alt="สลิปที่เลือก"
                        className="h-16 w-12 shrink-0 rounded-md object-cover ring-1 ring-border"
                    />
                ) : (
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                        <ImageUp className="size-5" aria-hidden="true" />
                    </span>
                )}
                <span className="min-w-0 flex-1">
                    <span className="block font-medium">{file ? "เปลี่ยนรูปสลิป" : "เลือกรูปสลิป"}</span>
                    <span className="block truncate text-muted-foreground">
                        {file ? file.name : "PNG, JPG หรือ WEBP ไม่เกิน 10MB (ระบบย่อให้)"}
                    </span>
                </span>
            </label>
            <FieldError>{error}</FieldError>
            <Button type="button" onClick={upload} loading={state === "uploading"} disabled={!file}>
                ส่งสลิป
            </Button>
        </div>
    );
}
