import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/client";
import { accountApi } from "@/lib/api/endpoints";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ source: string; id: string }> },
) {
    const { source, id } = await params;
    if (source !== "order" && source !== "topup" && source !== "gateway")
        return new NextResponse("ไม่พบใบเสร็จ", { status: 404 });
    try {
        const { url } = await accountApi.receiptPdf(source, id);
        return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store, private" } });
    } catch (err) {
        const status = err instanceof ApiError ? err.status : 500;
        if (status === 401)
            return NextResponse.redirect(new URL("/login?next=%2Faccount%2Freceipts", request.url));
        if (status === 422 && err instanceof ApiError)
            return new NextResponse(err.message, {
                status: 422,
                headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
            });
        return new NextResponse(status === 404 ? "ไม่พบใบเสร็จ" : "สร้างไฟล์ PDF ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", {
            status: status === 404 ? 404 : 502,
            headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
    }
}
