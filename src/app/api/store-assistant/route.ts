import { secretaryApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { z } from "zod";

// ใช้เซสชันของร้าน ไม่ฝังคีย์หรือรับสิทธิ์แอดมินจากวิดเจ็ต
const input = z.object({
    message: z.string().trim().min(1).max(1000),
    previous: z.array(z.string().max(1000)).max(6),
    persona: z.string().max(32),
    allowAi: z.boolean().default(false),
});

/** วิดเจ็ตถามก่อนเปิดแชต: ร้านเปิด AI ให้ลูกค้าไหม และส่งข้อความออกไปบริการภายนอกไหม */
export async function GET() {
    const config = await secretaryApi.customer().catch(() => null);
    return Response.json(
        { ai: Boolean(config?.enabled && config.ai), external: Boolean(config?.external) },
        { headers: { "Cache-Control": "private, no-store" } },
    );
}

export async function POST(request: Request) {
    if (!request.headers.get("content-type")?.startsWith("application/json") ||
        request.headers.get("sec-fetch-site")==="cross-site") return new Response(null,{status:403});
    const body = input.safeParse(await request.json().catch(() => null));
    if (!body.success) return new Response(null,{status:400});
    try {
        return Response.json(await secretaryApi.storefront(body.data), { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
        return Response.json({answer: error instanceof ApiError && error.status === 403 ? "ร้านปิดบริการแชตชั่วคราวค่ะ" : "ตอนนี้เช็กข้อมูลสดไม่ได้ค่ะ ลองดูรายการสินค้าหรือติดต่อทีมงานได้เลยนะคะ",
            links:[{label:"ดูสินค้า",href:"/products"},{label:"ติดต่อร้าน",href:"/support"}]}, {status:error instanceof ApiError ? error.status : 503});
    }
}
