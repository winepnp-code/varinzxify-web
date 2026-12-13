"use server";

import { revalidatePath } from "next/cache";
import { accountApi, adminApi, lineStickerApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { getActor } from "@/lib/auth";
import { run } from "./result";

export async function loadLineStickerDetails(code: string, stickerImages = true) {
    let canRetryQuote = false;
    const [quote, preview, wallet] = await Promise.all([
        run(async () => {
            try {
                return await lineStickerApi.quote(code);
            } catch (error) {
                canRetryQuote = !(error instanceof ApiError) || error.status >= 500 || error.status === 429 || Boolean(
                    error.details && typeof error.details === "object" && "price_status" in error.details && error.details.price_status === "awaiting_cost",
                );
                throw error;
            }
        }),
        stickerImages ? run(() => lineStickerApi.stickerImages(code)) : null,
        run(async () => (await getActor()) ? (await accountApi.profile()).balance_satang : null),
    ]);
    return { quote, canRetryQuote, preview, balance: wallet.ok ? wallet.data : null };
}

export async function loadLineStickerRecommendations(code: string) {
    return run(() => lineStickerApi.recommendations(code));
}

export async function buyLineSticker(form: FormData) {
    return run(() => lineStickerApi.buy({
        product_code: String(form.get("product_code") ?? ""),
        recipient_token: String(form.get("recipient_token") ?? "") || undefined,
        recipient_link: String(form.get("recipient_link") ?? "") || undefined,
        present_message: String(form.get("present_message") ?? "").trim() || undefined,
        price_satang: Number(form.get("price_satang")),
        request_id: String(form.get("request_id") ?? ""),
    }));
}

export async function checkLineStickerRecipient(input: Parameters<typeof lineStickerApi.checkRecipient>[0]) {
    return run(() => lineStickerApi.checkRecipient(input));
}

export async function saveLineSticker(input: unknown) {
    return run(async () => {
        await adminApi.saveLineSticker(input);
        revalidatePath("/admin/line-stickers");
    });
}

export async function lookupLineSticker(query: string) {
    return run(() => adminApi.lookupLineSticker(query));
}

export async function saveLineStickerMarkup(input: unknown) {
    return run(async () => {
        await adminApi.saveLineMarkup(input);
        revalidatePath("/admin/line-stickers");
    });
}

export async function saveLineStickerPlannedPrice(input: unknown) {
    return run(async () => {
        await adminApi.saveLinePlannedPrice(input);
        revalidatePath("/admin/line-stickers");
    });
}

export async function recheckLineSticker(id: string) {
    return run(async () => {
        await adminApi.recheckLineSticker(id);
        revalidatePath("/admin/line-stickers");
    });
}

export async function recheckLinePrice(code: string) {
    return run(() => adminApi.recheckLinePrice(code));
}
