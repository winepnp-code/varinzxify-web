import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/client";
import { taxApi } from "@/lib/api/endpoints";

/**
 * ปุ่ม "ดาวน์โหลด PDF ต้นฉบับ" (หน้า /account/tax-invoices/[id] และหลังบ้าน /admin/tax-requests)
 *   ขอลิงก์ชั่วคราว 5 นาทีจาก API GET /tax/invoices/:id/pdf (varinzxify-api/src/modules/invoices/tax-document.ts)
 *   แล้วพาเบราว์เซอร์ไปดาวน์โหลดไฟล์ทันที (ลิงก์สร้างใหม่ทุกครั้งที่กด จึงไม่หมดอายุค้างในหน้า)
 *   ยังไม่เข้าระบบ → กลับไปหน้าเอกสาร (หน้านั้นพาไปเข้าระบบให้) · ไม่ใช่ของตัวเอง/ยกเลิกแล้ว → 404
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    try {
        const { url } = await taxApi.invoicePdf(id);
        return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store, private" } });
    } catch (err) {
        const status = err instanceof ApiError ? err.status : 500;
        if (status === 401) return NextResponse.redirect(new URL(`/account/tax-invoices/${encodeURIComponent(id)}`, request.url));
        return new NextResponse(status === 404 ? "ไม่พบใบกำกับภาษี" : "สร้างไฟล์ PDF ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", {
            status: status === 404 ? 404 : 502,
            headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
    }
}
