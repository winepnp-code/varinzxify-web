/**
 * ย่อรูปในเบราว์เซอร์ก่อนอัปโหลด (canvas → WebP) — ไม่ต้องลงไลบรารีเพิ่ม
 * - ย่อให้พอดีกรอบ maxWidth × maxHeight (ไม่ขยายรูปเล็ก) — ไฟล์เล็กลงมาก ประหยัดพื้นที่ storage
 * - ตัด EXIF (ตำแหน่ง GPS, ข้อมูลกล้อง) ออกโดยอัตโนมัติ เพราะวาดใหม่บน canvas
 * - เบราว์เซอร์ที่เข้ารหัส WebP ไม่ได้ ใช้ JPEG สำหรับภาพทึบและ PNG สำหรับภาพที่อาจมีพื้นโปร่งใส
 */
export const IMAGE_INPUT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
/** ขนาดไฟล์ต้นฉบับสูงสุดที่รับ (ก่อนย่อ) */
export const IMAGE_INPUT_MAX = 10 * 1024 * 1024;
/** ขนาดหลังย่อต้องไม่เกินเพดานของ bucket product-images */
export const IMAGE_OUTPUT_MAX = 2 * 1024 * 1024;

export interface ImagePreset {
    maxWidth: number;
    maxHeight: number;
    quality?: number;
    targetKB?: number;
    label: string;
}

export const IMAGE_PRESETS = {
    product: { maxWidth: 800, maxHeight: 800, quality: 0.85, targetKB: 150, label: "800×800px (1:1)" },
    category: {maxWidth:800,maxHeight:450,quality:0.85,targetKB:100,label:"800×450px (16:9)"},
    game: {maxWidth:600,maxHeight:800,quality:0.85,targetKB:120,label:"600×800px"},
    coin: {maxWidth:256,maxHeight:256,quality:0.86,targetKB:30,label:"256×256px"},
    operator: {maxWidth:400,maxHeight:400,quality:0.86,targetKB:40,label:"400×400px"},
    banner: { maxWidth: 1600, maxHeight: 600, quality: 0.8, targetKB: 220, label: "1600×600px (8:3)" },
    logo: { maxWidth: 512, maxHeight: 512, targetKB: 65, label: "512×512px (สี่เหลี่ยมจัตุรัส พื้นโปร่งใส)" },
    // รูปปกแผ่นเสียงของกล่องเพลง (components/music/skins/vinyl.tsx)
    cover: { maxWidth: 256, maxHeight: 256, quality: 0.82, targetKB: 35, label: "256×256px (สี่เหลี่ยมจัตุรัส)" },
    favicon: { maxWidth: 128, maxHeight: 128, quality: 0.9, targetKB: 20, label: "128×128px (สี่เหลี่ยมจัตุรัส)" },
    // รูปโปรไฟล์ลูกค้า (components/features/account/avatar-upload.tsx)
    avatar: { maxWidth: 256, maxHeight: 256, quality: 0.82, targetKB: 35, label: "256×256px (สี่เหลี่ยมจัตุรัส)" },
    // สลิปโอนเงิน: ด้านยาวไม่เกิน 1280px ยังอ่าน QR บนสลิปได้ชัด แต่ไฟล์เล็กลงมาก (shrinkSlip ด้านล่าง)
    slip: { maxWidth: 1280, maxHeight: 1280, quality: 0.8, label: "สลิป (ย่ออัตโนมัติ)" },
} satisfies Record<string, ImagePreset>;

export const fmtBytes = (n: number) =>
    n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

export interface CompressedImage {
    blob: Blob;
    type: string;
    width: number;
    height: number;
    before: number;
    after: number;
}

export function checkImageFile(file: File): string | null {
    if (!IMAGE_INPUT_TYPES.includes(file.type)) return "รองรับเฉพาะไฟล์ JPG, PNG, WebP, AVIF";
    if (file.size > IMAGE_INPUT_MAX) return `ไฟล์ใหญ่เกิน ${fmtBytes(IMAGE_INPUT_MAX)} กรุณาเลือกรูปที่เล็กกว่านี้`;
    return null;
}

export async function compressImage(file: File, preset: ImagePreset): Promise<CompressedImage> {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, preset.maxWidth / bitmap.width, preset.maxHeight / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    try {
        if (!ctx) throw new Error("เบราว์เซอร์นี้ย่อรูปไม่ได้");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(bitmap, 0, 0, width, height);
    } finally {
        bitmap.close();
    }

    const encode = (type: string, quality: number) =>
        new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    let quality = preset.quality ?? 0.82;
    let blob = await encode("image/webp", quality);
    if (!blob || blob.type !== "image/webp") {
        blob = await encode(preset.targetKB && file.type !== "image/jpeg" ? "image/png" : "image/jpeg", quality);
    }
    if (preset.targetKB && blob && blob.type !== "image/png") {
        const target = Math.min(preset.targetKB * 1024, file.size);
        while (blob.size > target && quality > 0.58) {
            quality = Math.max(0.58, quality - 0.09);
            const smaller = await encode(blob.type, quality);
            if (!smaller || smaller.size >= blob.size) break;
            blob = smaller;
        }
    }
    // ยังใหญ่เกินเพดาน: ลดคุณภาพทีละขั้น
    while (blob && blob.type !== "image/png" && blob.size > IMAGE_OUTPUT_MAX && quality > 0.4) {
        quality -= 0.15;
        blob = await encode(blob.type, quality);
    }
    if (!blob) throw new Error("ย่อรูปไม่สำเร็จ");
    if (blob.size > IMAGE_OUTPUT_MAX) throw new Error("รูปยังใหญ่เกิน 2MB หลังย่อ กรุณาใช้รูปที่เล็กกว่านี้");
    return { blob, type: blob.type, width, height, before: file.size, after: blob.size };
}

/** ชนิดรูปที่ bucket payment-slips รับ */
const SLIP_TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * ย่อสลิปเป็น WebP ในเครื่องลูกค้าก่อนส่ง (ตัด EXIF ด้วย) → ประหยัดพื้นที่ storage และอัปโหลดเร็วขึ้น
 * ย่อไม่ได้ (เบราว์เซอร์เก่า) → คืนไฟล์เดิม ผู้เรียกต้องเช็กเพดาน 5MB เอง
 * ใช้ที่: payment/slip-upload.tsx (จ่ายคำสั่งซื้อ) · account/wallet-topup.tsx (เติมเงิน)
 */
export async function shrinkSlip(file: File): Promise<{ body: Blob; type: string; note: string | null }> {
    try {
        const out = await compressImage(file, IMAGE_PRESETS.slip);
        if (out.after < file.size && SLIP_TYPES.includes(out.type))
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
