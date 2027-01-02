"use server";

import { revalidatePath } from "next/cache";

import { pairDealApi, type PairBuyInput, premiumApi } from "@/lib/api/endpoints";

import { run } from "./result";

/** ซื้อคู่ถูกกว่า → API varinzxify-api/src/modules/pair-deals (ราคา สต๊อก กำไร ตรวจที่ API ทั้งหมด) */

/** ช่องที่ลูกค้าต้องกรอก + เงื่อนไขก่อนซื้อของทั้ง 2 แอป (โหลดตอนเปิดหน้าต่างซื้อ) */
export async function pairAppInfo(apps: { product_id: string; variant_id: string }[]) {
    return run(async () => {
        const products = [...new Set(apps.map((a) => a.product_id))];
        const all = (await Promise.all(products.map((id) => premiumApi.product(id)))).flat();
        return apps.flatMap(({ variant_id }) => all.filter((p) => p.variant_id === variant_id));
    });
}

/** ซื้อทั้งคู่ด้วยยอดเงิน · idempotency_key เดิม = ได้คำสั่งซื้อเดิม ไม่หักเงินซ้ำ */
export async function buyPair(input: PairBuyInput & { idempotency_key: string }) {
    return run(() => pairDealApi.buy(input));
}

/* ---------- หลังบ้าน ---------- */
export async function savePairDeal(id: string | null, input: unknown) {
    return run(async () => {
        const saved = await (id ? pairDealApi.update(id, input) : pairDealApi.create(input));
        revalidatePath("/", "layout"); // หน้าแรก หน้าสินค้า และหลังบ้านแสดงคู่ใหม่ทันที
        return saved;
    });
}

export async function removePairDeal(id: string) {
    return run(async () => {
        const removed = await pairDealApi.remove(id);
        revalidatePath("/", "layout");
        return removed;
    });
}
