"use server";

import { revalidatePath } from "next/cache";
import { discordGiftApi } from "@/lib/api/endpoints";
import { run } from "./result";

export async function buyDiscordGift(sku: string, price: number, requestId: string) {
    return run(() => discordGiftApi.buy({ sku, price_satang: price, request_id: requestId }));
}

export async function syncDiscordGifts() {
    return run(async () => {
        const result = await discordGiftApi.sync();
        revalidatePath("/admin/discord-gifts");
        revalidatePath("/discord-gifts");
        return result;
    });
}

export async function saveDiscordGift(sku: string, fields: Record<string, string>) {
    return run(async () => {
        await discordGiftApi.save({ sku, sale_satang: Math.round(Number(fields.price) * 100), active: fields.active === "1" });
        revalidatePath("/admin/discord-gifts");
        revalidatePath("/discord-gifts");
    });
}

export async function recheckDiscordGift(orderId: string) {
    return run(async () => {
        const result = await discordGiftApi.recheck(orderId);
        revalidatePath("/admin/discord-gifts");
        return result;
    });
}
