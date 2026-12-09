"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { accountApi, gameTopupApi, shopApi, taxApi } from "@/lib/api/endpoints";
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

/* ---------- ใบกำกับภาษี (หน้า /account/tax-invoices → API /tax/... ใน modules/invoices/tax.service.ts) ---------- */
const taxDone = () => {
    revalidatePath("/account/tax-invoices");
    return undefined;
};
/** ส่งคำขอใหม่ (ถ้ามี id = แก้คำขอที่แอดมินขอให้แก้ แล้วส่งตรวจใหม่) — API ตรวจสิทธิ์/ยอดขั้นต่ำ/ขอซ้ำเอง */
export async function submitTaxRequest(input: unknown, id?: string) {
    return run(async () => {
        await (id ? taxApi.update(id, input) : taxApi.create(input));
        return taxDone();
    });
}
export async function cancelTaxRequest(id: string) {
    return run(async () => {
        await taxApi.cancel(id);
        return taxDone();
    });
}
export async function deleteTaxProfile(id: string) {
    return run(async () => {
        await taxApi.deleteProfile(id);
        return taxDone();
    });
}

/* ---------- เติมเกม / เติมเงินมือถือ / บัตร (หน้า /games, /mobile, /cards) ---------- */
/** สั่ง + จ่ายด้วยยอดเงินทันที → API POST /game-topup/orders (ตรวจ UID/เบอร์/ยอดเงิน/กันกดซ้ำที่ API) · บัตรไม่ต้องส่ง player_uid */
export async function orderGameTopup(input: {
    variant_id: string;
    player_uid?: string;
    player_server?: string;
    idempotency_key: string;
}) {
    return run(() => gameTopupApi.order(input));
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
