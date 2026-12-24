"use server";

import { revalidatePath } from "next/cache";
import { discordGiftApi } from "@/lib/api/endpoints";
import { run } from "./result";

/** Server Action ของร้าน Discord → API varinzxify-api/src/modules/discord-gifts */
const refresh = () => {
    revalidatePath("/admin/discord-gifts");
    revalidatePath("/discord-gifts");
};

export async function buyDiscordGift(sku: string, price: number, requestId: string) {
    return run(() => discordGiftApi.buy({ sku, expected_satang: price, request_id: requestId }));
}

/** ห้องลองสวม: ค้นของในหมวด หรือโหลดราคาล่าสุดของชิ้นที่ใส่อยู่ (skus) */
export async function findDiscordGifts(query: { kind?: string; q?: string; page?: string; skus?: string }) {
    return run(() => discordGiftApi.catalog(query));
}

export async function syncDiscordGifts() {
    return run(async () => {
        const result = await discordGiftApi.sync();
        refresh();
        return result;
    });
}

/** คีย์ลับส่งเป็น FormData · ช่องที่เว้นว่าง = ใช้ค่าเดิม */
export async function saveDiscordKeys(form: FormData) {
    return run(async () => {
        await discordGiftApi.saveConnection({
            api_key: String(form.get("api_key") ?? "").trim() || undefined,
            webhook_secret: String(form.get("webhook_secret") ?? "").trim() || undefined,
        });
        refresh();
    });
}

export async function setDiscordShopOpen(enabled: boolean) {
    return run(async () => {
        await discordGiftApi.saveConnection({ enabled });
        // เมนูทั้งเว็บอ่านสวิตช์นี้จากค่าตั้งร้าน (lib/nav-links.ts)
        revalidatePath("/", "layout");
    });
}

export async function saveDiscordTiers(
    tiers: { scope: string; reference_satang: number; sale_satang: number | null; reseller_satang: number | null; active: boolean }[],
) {
    return run(async () => {
        await discordGiftApi.saveTiers({ tiers });
        refresh();
    });
}

export async function saveDiscordProduct(sku: string, fields: Record<string, string>) {
    return run(async () => {
        const mode = fields.mode ?? "tier";
        await discordGiftApi.saveProduct({
            sku,
            mode,
            sale_satang: mode === "own" ? Math.round(Number(fields.price) * 100) : undefined,
        });
        refresh();
    });
}

export async function recheckDiscordGift(orderId: string) {
    return run(async () => {
        const result = await discordGiftApi.recheck(orderId);
        refresh();
        return result;
    });
}

export async function refundDiscordGift(orderId: string) {
    return run(async () => {
        const result = await discordGiftApi.refund(orderId);
        refresh();
        return result;
    });
}
