"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useState } from "react";

import type { ActionResult } from "@/app/actions/result";
import { Loader } from "@/components/ui/loaders/loader";
import { toast } from "@/components/ui/overlay";
import {
    checkImageFile,
    compressImage,
    fmtBytes,
    IMAGE_INPUT_MAX,
    IMAGE_INPUT_TYPES,
    IMAGE_OUTPUT_MAX,
    type ImagePreset,
} from "@/lib/image-compress";
import { publicImageUrl } from "@/lib/storage-url";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { MediaPicker } from "./media-library";
import { saveMedia } from "@/app/actions/admin";

/**
 * อัปโหลดรูป 1 รูป (โลโก้ favicon แบนเนอร์): ย่อ + แปลง WebP ในเบราว์เซอร์ → signed upload URL → คืน path
 * รูปเก่าถูกลบออกจาก storage ที่ฝั่ง API เมื่อบันทึกค่าใหม่ (ไม่มีไฟล์ค้าง)
 */
export function ImageUploader({
    value,
    onChange,
    preset,
    requestUpload,
    library,
    name,
    aspect = "aspect-square",
}: {
    value: string | null;
    onChange: (path: string | null) => void;
    preset: ImagePreset;
    requestUpload: (contentType: string) => Promise<ActionResult<{ path: string; token: string }>>;
    /** ชื่อ hidden input สำหรับฟอร์มแบบ FormData */
    name?: string;
    library?: boolean;
    aspect?: string;
}) {
    const [busy, setBusy] = useState(false);
    const [info, setInfo] = useState<string | null>(null);
    const src = publicImageUrl(value);

    // เลือกไฟล์ → ตรวจ → ย่อ/แปลง WebP → ขอลิงก์อัปโหลด (Server Action) → อัปโหลดตรงไป Storage
    // ผิดพลาดทุกขั้นแจ้งเป็น toast
    async function pick(file: File) {
        setInfo(null);
        const bad = checkImageFile(file);
        if (bad) return void toast.error(bad);
        setBusy(true);
        try {
            const img = await compressImage(file, preset);
            const signed = await requestUpload(img.type);
            if (!signed.ok) return void toast.error(signed.message);
            const up = await getBrowserClient()
                .storage.from("product-images")
                .uploadToSignedUrl(signed.data.path, signed.data.token, img.blob, { contentType: img.type });
            if (up.error) return void toast.error("อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
            if (library) {
                const row=await saveMedia({path:signed.data.path,folder:"หมวดหมู่",label:file.name.slice(0,120)});
                if(!row.ok)return void toast.error(row.message);
                onChange(row.data.path);
            } else onChange(signed.data.path);
            if (preset.minWidth && img.width < preset.minWidth)
                toast.warning("รูปนี้เล็กไปหน่อย อาจไม่คมชัด", {
                    description: `รูปกว้าง ${img.width}px แนะนำอย่างน้อย ${preset.minWidth}px`,
                });
            toast.success("อัปโหลดรูปแล้ว", { description: "อย่าลืมกดบันทึกด้านล่าง" });
            setInfo(
                `${img.width}×${img.height}px · ${fmtBytes(img.before)} → ${fmtBytes(img.after)} (ประหยัด ${Math.max(0, Math.round((1 - img.after / img.before) * 100))}%)`,
            );
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "ย่อรูปไม่สำเร็จ");
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="flex flex-col gap-2">
            {name && <input type="hidden" name={name} value={value ?? ""} />}
            <div className="flex flex-wrap items-start gap-3">
                <label
                    className={cn(
                        "relative flex w-40 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/40 text-center text-xs text-muted-foreground transition hover:border-primary hover:bg-primary/5",
                        aspect,
                        busy && "pointer-events-none opacity-70",
                    )}
                >
                    {src ? (
                        // eslint-disable-next-line @next/next/no-img-element -- ตัวอย่างรูปที่เพิ่งอัปโหลด (ไม่ผ่าน next/image เพื่อเห็นไฟล์จริงทันที)
                        <img src={src} alt="" className="absolute inset-0 size-full object-contain p-1" />
                    ) : busy ? (
                        <Loader label="กำลังย่อและอัปโหลดรูป" />
                    ) : (
                        <>
                            <ImagePlus aria-hidden="true" />
                            เลือกรูป
                        </>
                    )}
                    {busy && src && (
                        <span className="absolute inset-0 grid place-items-center bg-background/70">
                            <Loader label="กำลังย่อและอัปโหลดรูป" />
                        </span>
                    )}
                    <input
                        type="file"
                        accept={IMAGE_INPUT_TYPES.join(",")}
                        className="sr-only"
                        disabled={busy}
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void pick(f);
                            e.target.value = "";
                        }}
                    />
                </label>
                <div className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-muted-foreground">
                    <span>
                        ขนาดแนะนำ <b className="text-foreground">{preset.label}</b>
                    </span>
                    <span>
                        ไฟล์ JPG / PNG / WebP / AVIF ไม่เกิน {fmtBytes(IMAGE_INPUT_MAX)} · ระบบย่อและแปลงเป็น WebP ให้อัตโนมัติ
                        (ไม่เกิน {fmtBytes(IMAGE_OUTPUT_MAX)})
                    </span>
                    {library && <MediaPicker onPick={onChange}/>}
                    {info && <span className="text-success">{info}</span>}
                    {value && (
                        <button
                            type="button"
                            onClick={() => onChange(null)}
                            className="inline-flex w-fit items-center gap-1 text-destructive hover:underline"
                        >
                            <Trash2 className="size-3.5" aria-hidden="true" /> เอารูปออก
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
