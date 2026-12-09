"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { accountApi, shopApi } from "@/lib/api/endpoints";
import { clearCartToken } from "@/lib/cart-owner";
import { createClient } from "@/lib/supabase/server";

import { run } from "./result";

/** หลังเข้าสู่ระบบ: ย้ายตะกร้าผู้เยี่ยมชม (cookie) เข้าบัญชี */
export async function mergeGuestCart() {
    await shopApi.mergeCart().catch(() => undefined);
    await clearCartToken();
}

export async function updateProfile(input: unknown) {
    return run(async () => {
        await accountApi.updateProfile(input);
        revalidatePath("/account");
        return undefined;
    });
}

/** ถอดรหัสข้อมูลบัญชีที่ส่งมอบ (เจ้าของเท่านั้น) — ไม่ cache */
export async function revealDelivery(orderItemId: string) {
    return run(() => accountApi.reveal(orderItemId));
}

export async function markNotificationsRead() {
    return run(async () => {
        await accountApi.markNotificationsRead();
        revalidatePath("/account/notifications");
        return undefined;
    });
}

export async function signOut() {
    const supabase = await createClient();
    await supabase?.auth.signOut();
    redirect("/");
}

export async function requestTaxInvoice(input: unknown) {
    return run(() => accountApi.requestTaxInvoice(input)); // API จำกัดความถี่ต่อผู้ใช้แล้ว
}

/* ---------- กระเป๋าเงิน ---------- */
export async function requestTopupUpload(contentType: string) {
    return run(() => accountApi.topupUpload(contentType));
}

export async function submitTopup(input: { amount_satang: number; storage_path: string }) {
    return run(async () => {
        const r = await accountApi.submitTopup(input);
        revalidatePath("/account/wallet");
        revalidatePath("/account/wallet/topup");
        return r;
    });
}

export async function startOnlineTopup(input: { method: "promptpay" | "truemoney"; amount_satang: number }) {
    return run(() => accountApi.startOnlineTopup(input));
}

export async function checkOnlineTopup(id: string) {
    return run(() => accountApi.onlineTopupStatus(id));
}
