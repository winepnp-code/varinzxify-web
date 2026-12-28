"use server";

import { revalidatePath } from "next/cache";

import { robuxApi } from "@/lib/api/endpoints";

import { run } from "./result";

/** Server Action ของร้าน Robux → API varinzxify-api/src/modules/robux */
const refresh = () => {
    revalidatePath("/admin/robux");
    revalidatePath("/admin/money");
    revalidatePath("/games", "layout");
};

export async function checkRobuxUser(input: { variant_id: string; username: string }) {
    return run(() => robuxApi.check(input));
}

export async function orderRobux(input: { variant_id: string; username: string; idempotency_key: string }) {
    return run(() => robuxApi.order(input));
}

/** คีย์ลับส่งเป็น FormData · ช่องที่เว้นว่าง = ใช้ค่าเดิม */
export async function saveRobuxKeys(form: FormData) {
    return run(async () => {
        await robuxApi.saveConnection({
            api_key: String(form.get("api_key") ?? "").trim() || undefined,
            webhook_secret: String(form.get("webhook_secret") ?? "").trim() || undefined,
        });
        refresh();
    });
}

export async function setRobuxOpen(enabled: boolean) {
    return run(async () => {
        await robuxApi.saveConnection({ enabled });
        refresh();
    });
}

export async function saveRobuxPackages(input: Parameters<typeof robuxApi.savePackages>[0]) {
    return run(async () => {
        await robuxApi.savePackages(input);
        refresh();
    });
}
