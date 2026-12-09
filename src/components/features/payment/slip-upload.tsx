"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { requestSlipUpload, submitSlip } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { getBrowserClient } from "@/lib/supabase/client";

const TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX = 5 * 1024 * 1024;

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

    async function upload() {
        if (!file) return setError("กรุณาเลือกไฟล์สลิป");
        if (!TYPES.includes(file.type)) return setError("รองรับเฉพาะ PNG, JPG, WEBP");
        if (file.size > MAX) return setError("ไฟล์ต้องไม่เกิน 5MB");
        setError(null);
        setState("uploading");
        // ปัญหาฝั่งระบบ → toast (ลองกดใหม่ได้เลย)
        const fail = (text: string) => {
            setState("idle");
            toast.error(text);
        };
        const signed = await requestSlipUpload({ payment_id: paymentId, content_type: file.type });
        if (!signed.ok) return fail(signed.message);
        const { error: upErr } = await getBrowserClient()
            .storage.from("payment-slips")
            .uploadToSignedUrl(signed.data.path, signed.data.token, file, { contentType: file.type });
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
            <input
                id="slip"
                type="file"
                accept={TYPES.join(",")}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="text-sm file:me-3 file:rounded-full file:border-0 file:bg-secondary file:px-4 file:py-2 file:text-secondary-foreground"
            />
            <FieldError>{error}</FieldError>
            <Button type="button" onClick={upload} loading={state === "uploading"} disabled={!file}>
                ส่งสลิป
            </Button>
        </div>
    );
}
