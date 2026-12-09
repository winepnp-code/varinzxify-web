import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/client";
import { adminApi } from "@/lib/api/endpoints";

/** ส่งออก CSV: ส่งต่อไฟล์จาก API (API ตรวจสิทธิ์และสร้างไฟล์ UTF-8 BOM ให้ Excel ภาษาไทย) */
export async function GET(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
    const { resource } = await params;
    try {
        const res = await adminApi.exportCsv(resource, Object.fromEntries(request.nextUrl.searchParams));
        return new NextResponse(res.body, {
            headers: {
                "Content-Type": res.headers.get("content-type") ?? "text/csv; charset=utf-8",
                "Content-Disposition":
                    res.headers.get("content-disposition") ?? `attachment; filename="${resource}.csv"`,
                "Cache-Control": "no-store, private",
            },
        });
    } catch (err) {
        const status = err instanceof ApiError ? err.status : 500;
        return NextResponse.json(
            { error: { message: status === 403 ? "ไม่มีสิทธิ์" : "ส่งออกไม่สำเร็จ" } },
            { status: status === 403 || status === 404 || status === 401 ? status : 500 },
        );
    }
}
