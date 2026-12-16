"use client";

import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { productImageAttach, productImageUpload } from "@/app/actions/admin";
import type { ActionResult } from "@/app/actions/result";
import { ActionButton } from "@/components/features/admin/controls";
import { Loader } from "@/components/ui/loaders/loader";
import { confirm, toast } from "@/components/ui/overlay";
import { checkImageFile, compressImage, fmtBytes, IMAGE_INPUT_TYPES, IMAGE_PRESETS } from "@/lib/image-compress";
import { getBrowserClient } from "@/lib/supabase/client";
import { MediaPicker } from "./media-library";

/** อัปโหลดรูปสินค้าตรงไป Storage ด้วย signed upload URL (ไฟล์ไม่ผ่านเซิร์ฟเวอร์เว็บ, ไม่ใช้ service key ฝั่งลูกค้า) */
export default function ProductImages({
    productId,
    images,
}: {
    productId: string;
    images: { id: string; url: string; alt: string | null; remove: () => Promise<ActionResult<unknown>> }[];
}) {
    const router = useRouter();
    const [pending, start] = useTransition();

    // ตรวจไฟล์ → ย่อ/แปลง WebP → ขอลิงก์ → อัปโหลดตรงไป Storage → ผูกรูปกับสินค้า (แจ้งผลทุกขั้นเป็น toast)
    function upload(file: File) {
        const bad = checkImageFile(file);
        if (bad) return void toast.error(bad);
        start(async () => {
            const img = await compressImage(file, IMAGE_PRESETS.product).catch((e: Error) => e);
            if (img instanceof Error) return void toast.error(img.message);
            const url = URL.createObjectURL(img.blob);
            const accepted = await confirm({
                title: "พรีวิวก่อนเพิ่มรูปสินค้า",
                description: images.length
                    ? "รูปนี้จะแสดงในแกลเลอรีหน้ารายละเอียดสินค้า"
                    : "รูปแรกจะแสดงเป็นรูปปกในรายการสินค้าและในหน้ารายละเอียด",
                confirmText: "เพิ่มรูปสินค้า",
                cancelText: "ยกเลิก",
                body: (
                    <Image
                        src={url}
                        alt="รูปสินค้าตัวอย่างก่อนอัปโหลด"
                        width={img.width}
                        height={img.height}
                        unoptimized
                        className="mx-auto max-h-64 w-full rounded-lg object-contain"
                    />
                ),
            });
            URL.revokeObjectURL(url);
            if (!accepted) return;
            const signed = await productImageUpload(productId, img.type);
            if (!signed.ok) return void toast.error(signed.message);
            const up = await getBrowserClient()
                .storage.from("product-images")
                .uploadToSignedUrl(signed.data.path, signed.data.token, img.blob, { contentType: img.type });
            if (up.error) return void toast.error("อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
            const att = await productImageAttach(productId, signed.data.path);
            if (!att.ok) return void toast.error(att.message);
            toast.success("อัปโหลดรูปแล้ว", {
                description: `${img.width}×${img.height}px · ${fmtBytes(img.before)} → ${fmtBytes(img.after)}`,
            });
            router.refresh();
        });
    }

    return (
        // ใช้ในการ์ด "รูปภาพสินค้า" ของหน้าสินค้า (product-editor.tsx) → ไม่มีกรอบ/หัวข้อของตัวเอง
        <div>
            <p className="mb-4 text-sm text-muted-foreground">
                แนะนำ <b className="text-foreground">{IMAGE_PRESETS.product.label}</b> · ไฟล์ JPG/PNG/WebP/AVIF ไม่เกิน
                10MB · ระบบย่อและแปลงเป็น WebP ให้อัตโนมัติ (ประหยัดพื้นที่) · รูปแรกเป็นรูปปก
            </p>
            <MediaPicker onPick={path=>start(async()=>{
                const result=await productImageAttach(productId,path);
                if(!result.ok) return void toast.error(result.message);
                toast.success("เพิ่มรูปจากคลังแล้ว");
                router.refresh();
            })}/>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {images.map((im) => (
                    <li key={im.id} className="flex flex-col gap-2">
                        <Image
                            src={im.url}
                            alt={im.alt ?? ""}
                            width={240}
                            height={240}
                            className="aspect-square rounded-lg border border-border object-cover"
                        />
                        <ActionButton action={im.remove} label="ลบรูป" confirm="ยืนยันลบ" variant="ghost" done="ลบแล้ว" />
                    </li>
                ))}
                <li>
                    <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border text-sm text-muted-foreground hover:bg-muted">
                        {pending ? <Loader label="กำลังย่อและอัปโหลดรูป" /> : <ImagePlus aria-hidden="true" />}
                        {pending ? "กำลังย่อและอัปโหลด" : "เพิ่มรูป"}
                        <input
                            type="file"
                            accept={IMAGE_INPUT_TYPES.join(",")}
                            className="sr-only"
                            disabled={pending}
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) upload(f);
                                e.target.value = "";
                            }}
                        />
                    </label>
                </li>
            </ul>
        </div>
    );
}
