"use server";

import { revalidatePath } from "next/cache";

import { advisorApi } from "@/lib/api/endpoints";

import { run } from "./result";

// ที่ปรึกษาร้าน (app/admin/advisor) · API ตรวจสิทธิ์และค่าที่ส่งทุกครั้ง
export async function askAdvisor(question: string) {
    return run(() => advisorApi.ask(question));
}

export async function saveAdvisor(input: {
    wholesale_profit_satang: number;
    retail_profit_satang: number;
    sell_percent: number;
    cover_days: number;
}) {
    return run(async () => {
        const saved = await advisorApi.update(input);
        revalidatePath("/admin/advisor");
        return saved;
    });
}
