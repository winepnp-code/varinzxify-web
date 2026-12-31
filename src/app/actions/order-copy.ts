"use server";

import { z } from "zod";

import { accountApi, premiumApi } from "@/lib/api/endpoints";
import { type CopyOrder, itemBlocks } from "@/lib/delivery-text";

import { run } from "./result";

/**
 * คัดลอกข้อมูลสินค้าหลายรายการ/หลายคำสั่งซื้อในครั้งเดียว → features/account/order-copy.tsx
 * API ตรวจเจ้าของทุกคำสั่งซื้อ (ไม่ใช่ของตัวเอง = 404) · ไม่เก็บแคช เพราะเป็นข้อมูลบัญชี
 */

/** คำสั่งซื้อต่อครั้งที่คัดลอกได้ (ตรงกับ MAX_ORDERS ใน order-copy.tsx) */
const picksInput = z
    .array(
        z.object({
            order_id: z.uuid(),
            order_no: z.string().max(60),
            paid_at: z.string().nullable(),
            /** รายการแอปพรีเมียม (อยู่ใน GET /premium/orders/:id/delivery) */
            premium: z.array(z.uuid()).max(50),
            /** รายการอื่นที่ส่งข้อมูลให้แล้ว (GET /order-items/:id/delivery) */
            other: z.array(z.uuid()).max(50),
        }),
    )
    .min(1)
    .max(30);
export type CopyPick = z.input<typeof picksInput>[number];

/** ประวัติคำสั่งซื้อของฉัน ทีละหน้า (แผงเลือกรายการที่จะคัดลอก) */
export async function loadCopyOrders(page: number) {
    return run(async () => {
        const { items, meta } = await accountApi.orders({ page, pageSize: 20 });
        return { items, more: meta.page < meta.totalPages };
    });
}

async function loadOne(p: CopyPick): Promise<CopyOrder> {
    const [premium, other] = await Promise.all([
        p.premium.length ? premiumApi.delivery(p.order_id) : null,
        Promise.all(p.other.map((id) => accountApi.reveal(id))),
    ]);
    return {
        order_no: p.order_no,
        paid_at: p.paid_at,
        blocks: [
            ...(premium?.items ?? []).filter((it) => p.premium.includes(it.order_item_id)).flatMap(itemBlocks),
            ...other.flatMap((it) =>
                it.secrets.map((text, n) => ({
                    title: `▸ ${it.product_name} · ${it.variant_name}${it.secrets.length > 1 ? ` (ชิ้นที่ ${n + 1})` : ""}`,
                    body: text,
                    rules: "",
                })),
            ),
        ],
    };
}

/** ดึงข้อมูลของคำสั่งซื้อที่เลือก เรียงตามที่ส่งมา · ดึงไม่ได้แม้รายการเดียว = แจ้งผิดพลาด (ไม่คัดลอกแบบขาดเงียบ ๆ) */
export async function loadCopyData(input: CopyPick[]) {
    return run(async () => {
        const picks = picksInput.parse(input);
        const out: CopyOrder[] = [];
        // ทีละ 5 คำสั่งซื้อ ไม่ยิง API พร้อมกันทั้งหมด
        for (let i = 0; i < picks.length; i += 5) out.push(...(await Promise.all(picks.slice(i, i + 5).map(loadOne))));
        return out;
    });
}
