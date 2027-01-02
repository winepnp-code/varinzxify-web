"use server";

import { revalidatePath } from "next/cache";

import { scanPayApi } from "@/lib/api/endpoints";

import { run } from "./result";

/** สแกนจ่ายพร้อมเพย์แล้วซื้อทันที → API varinzxify-api/src/modules/scan-pay */
export async function scanPayOptions() {
    return run(() => scanPayApi.options());
}

export async function startScanPay(input: Parameters<typeof scanPayApi.start>[0]) {
    return run(async () => {
        const result = await scanPayApi.start(input);
        if (input.kind === "cart") revalidatePath("/", "layout"); // ตะกร้าว่างแล้ว
        return result;
    });
}

export async function scanPayStatus(id: string) {
    return run(() => scanPayApi.status(id));
}

/** ไม่จ่ายแล้ว: คืนของให้คนอื่นซื้อได้ทันที */
export async function cancelScanPay(id: string) {
    return run(() => scanPayApi.cancel(id));
}
