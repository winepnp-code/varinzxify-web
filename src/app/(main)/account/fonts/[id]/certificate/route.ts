import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/client";
import { fontApi } from "@/lib/api/endpoints";

/**
 * โหลดใบรับรองจากคลังฟอนต์: ขอลิงก์ 5 นาทีจาก API (GET /fonts/licenses/:id/certificate) แล้วพาไปที่ไฟล์
 * ลิงก์จริงไม่ถูกเก็บไว้ในหน้าเว็บ (กดใหม่ = ลิงก์ใหม่) ← components/features/fonts/my-fonts.tsx
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    try {
        const { url } = await fontApi.certificate(id);
        return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store, private" } });
    } catch (err) {
        const status = err instanceof ApiError ? err.status : 500;
        if (status === 401) return NextResponse.redirect(new URL("/login?next=%2Faccount%2Ffonts", request.url));
        const message =
            err instanceof ApiError && (status === 403 || status === 422)
                ? err.message
                : status === 404
                  ? "ไม่พบใบอนุญาต"
                  : "เปิดไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
        return new NextResponse(message, {
            status: status === 404 || status === 403 || status === 422 ? status : 502,
            headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
    }
}
