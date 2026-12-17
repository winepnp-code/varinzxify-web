"use client";

import { useEffect, useState } from "react";

// FeelFreePay ส่งภาพรวมโลโก้และยอดเงินมาใน PNG เดียว ตัดตามตำแหน่ง QR จริงโดยไม่สร้างรหัสใหม่
async function cropTopupQr(source: string) {
    const image = new Image();
    image.src = source;
    const [{ default: decode }] = await Promise.all([import("jsqr"), image.decode()]);
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return source;

    const readCode = () => {
        const { width, height } = canvas;
        const pixels = ctx.getImageData(0, 0, width, height);
        return decode(pixels.data, width, height, { inversionAttempts: "dontInvert" });
    };

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const code = readCode();
    if (!code) return source;

    const { topLeftCorner, topRightCorner, bottomLeftCorner, bottomRightCorner } = code.location;
    const corners = [topLeftCorner, topRightCorner, bottomLeftCorner, bottomRightCorner];
    const xs = corners.map((point) => point.x);
    const ys = corners.map((point) => point.y);
    const x = Math.floor(Math.min(...xs)) - 1;
    const y = Math.floor(Math.min(...ys)) - 1;
    const side = Math.ceil(Math.max(Math.max(...xs) - x, Math.max(...ys) - y)) + 1;
    // เว้นขอบขาว 4 ช่องรอบ QR เพื่อให้แอปธนาคารแยกขอบได้แม้ใช้โหมดมืด
    const padding = Math.ceil((side * 4) / (17 + 4 * code.version));
    canvas.width = canvas.height = side + 2 * padding;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, x / scale, y / scale, side / scale, side / scale, padding, padding, side, side);

    // ใช้รูปต้นฉบับหากอ่านภาพที่ตัดแล้วไม่ได้หรือข้อมูลไม่ตรงกัน
    const check = readCode();
    if (
        !check ||
        check.binaryData.length !== code.binaryData.length ||
        !check.binaryData.every((byte, index) => byte === code.binaryData[index])
    ) return source;
    return canvas.toDataURL("image/png");
}

// ใช้รูปเดียวกันทั้งตอนแสดงและบันทึก ไม่ตัดซ้ำเมื่อเช็กสถานะรายการเดิม
export function useTopupQr(source?: string | null) {
    const png = source?.startsWith("data:image/png;base64,") ? source : undefined;
    const [qr, setQr] = useState<{ png: string; url: string }>();
    useEffect(() => {
        if (!png) return;
        let active = true;
        cropTopupQr(png)
            .catch(() => png)
            .then((url) => {
                if (active) setQr({ png, url });
            });
        return () => {
            active = false;
        };
    }, [png]);

    if (!png) return source;
    return qr?.png === png ? qr.url : undefined;
}
