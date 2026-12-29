"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { accountApi, gameTopupApi, shopApi, taxApi } from "@/lib/api/endpoints";
import { clearCartToken } from "@/lib/cart-owner";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/cookie-options";
import { createClient } from "@/lib/supabase/server";

import { run } from "./result";

// API ตรวจบัญชีจาก JWT และยืนยัน 2FA ก่อนเปิดสิทธิ์เจ้าของร้าน
export async function acceptOwnerInvite() {
    return run(() => accountApi.acceptOwnerInvite());
}

/** หลังเข้าสู่ระบบ: ย้ายตะกร้าผู้เยี่ยมชม (cookie) เข้าบัญชี */
export async function mergeGuestCart() {
    await shopApi.mergeCart().catch(() => undefined);
    await clearCartToken();
}

/* ---------- ข้อมูลส่วนตัว (หน้า /account → API /me/... ใน varinzxify-api/src/modules/users/user.service.ts) ---------- */
// การ์ดโปรไฟล์อยู่ใน layout ของ /account → revalidate ทั้ง layout
const accountDone = () => {
    revalidatePath("/account", "layout");
    return undefined;
};

export async function updateProfile(input: unknown) {
    return run(async () => {
        await accountApi.updateProfile(input);
        return accountDone();
    });
}

/** ตั้งชื่อผู้ใช้ครั้งแรก (ครั้งเดียว ตั้งแล้วเปลี่ยนเองไม่ได้) */
export async function setUsername(username: string) {
    return run(async () => {
        await accountApi.setUsername(username);
        return accountDone();
    });
}

/** หน้าสมัคร: เช็กว่าชื่อผู้ใช้ว่างไหม (ไม่ต้องเข้าสู่ระบบ) */
export async function checkUsername(username: string) {
    return run(() => accountApi.usernameAvailable(username));
}

/* ---------- อีเมลบัญชี (API เลือกช่องทางส่งอีเมลของร้านหรือช่องทางกู้บัญชีสำรอง) ---------- */
/** สมัครสมาชิก (register-form.tsx) → POST /auth/signup → อีเมลยืนยันจากร้าน */
export async function registerAccount(input: {
    email: string;
    password: string;
    username: string;
    referral_code?: string;
    /** Cloudflare Turnstile (API ตรวจ) */
    captchaToken?: string;
}) {
    return run(() => accountApi.signup(input));
}
/** ส่งอีเมลยืนยันอีกครั้ง (resend-confirmation.tsx) → POST /auth/resend */
export async function resendConfirmation(email: string) {
    return run(() => accountApi.resendConfirmation(email));
}
/** ลืมรหัสผ่าน (password-forms.tsx) → POST /auth/password-reset */
export async function requestPasswordReset(email: string, captchaToken?: string) {
    return run(() => accountApi.passwordReset(email, captchaToken));
}

/**
 * เข้าสู่ระบบด้วยอีเมลหรือชื่อผู้ใช้ (หน้า /login · login-form.tsx) → API POST /auth/login
 * ผ่าน API ทุกครั้งเพื่อให้ด่านรหัสผิด (5 ครั้ง/บัญชี 20 ครั้ง/IP ใน 15 นาที) และ log ทำงาน (varinzxify-api/src/modules/users/login-guard.ts)
 * token ถูกใช้ใน server action เพื่อให้ Supabase SSR ตั้ง session cookie แล้วทิ้ง ไม่ส่งถึงเบราว์เซอร์
 * หน้าเว็บทำขั้นตอน 2FA / รวมตะกร้าต่อเองหลังได้ ok
 */
export async function loginWithPassword(identifier: string, password: string, captchaToken?: string) {
    return run(async () => {
        const t = await accountApi.login(identifier, password, captchaToken);
        const supabase = await createClient();
        if (!supabase) throw new Error("ระบบเข้าสู่ระบบยังไม่พร้อม");
        const { error } = await supabase.auth.setSession(t);
        if (error) throw new Error("เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่");
        return undefined;
    });
}

/** ขอลิงก์อัปโหลดรูปโปรไฟล์ → อัปโหลดเสร็จแล้วเรียก updateProfile({ avatar_path }) */
export async function requestAvatarUpload(contentType: string) {
    return run(() => accountApi.avatarUpload(contentType));
}

/** เปลี่ยนรหัสผ่านเอง (ต้องใส่รหัสเดิม) */
export async function changePassword(input: { current_password: string; new_password: string }) {
    return run(async () => {
        await accountApi.changePassword(input);
        revalidatePath("/account/settings");
        return undefined;
    });
}

/**
 * ลบบัญชีของตัวเอง (หน้า /account/settings → account-delete.tsx)
 * → POST /me/delete (API ล้างข้อมูลส่วนตัว + ระงับถาวร) สำเร็จแล้วล้าง session ในเครื่องและกลับหน้าแรก
 */
export async function deleteAccount(input: { confirm: string; password?: string }) {
    const res = await run(() => accountApi.deleteAccount(input));
    if (!res.ok) return res;
    const supabase = await createClient();
    // บัญชีถูกระงับแล้ว ออกจากระบบเฉพาะเครื่องนี้ (ฝั่ง Supabase อาจปฏิเสธ token ไปแล้ว ไม่เป็นไร)
    await supabase?.auth.signOut({ scope: "local" }).catch(() => undefined);
    (await cookies()).delete(SESSION_ONLY_COOKIE);
    await clearCartToken().catch(() => undefined);
    redirect("/?account=deleted");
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

export async function signOut(): Promise<string | null> {
    const supabase = await createClient();
    if (supabase) {
        try {
            // ออกเฉพาะเครื่องนี้ (ค่าเดิม global ทำให้กดออกที่มือถือแล้วคอมหลุดด้วย)
            const { error } = await supabase.auth.signOut({ scope: "local" });
            if (error) return "ออกจากระบบไม่สำเร็จ กรุณาลองใหม่";
        } catch {
            return "ออกจากระบบไม่สำเร็จ กรุณาลองใหม่";
        }
    }
    (await cookies()).delete(SESSION_ONLY_COOKIE);
    redirect("/");
}

/* ---------- ใบเสร็จ PDF (หน้า /account/receipts) ---------- */
export async function emailReceipt(source: "order" | "topup" | "gateway", id: string) {
    return run(() => accountApi.emailReceipt(source, id));
}

/* ---------- ใบกำกับภาษี (หน้า /account/tax-invoices → API /tax/... ใน modules/invoices/tax.service.ts) ---------- */
const taxDone = () => {
    revalidatePath("/account/tax-invoices");
    return undefined;
};
/** ส่งคำขอใหม่ (ถ้ามี id = แก้คำขอที่แอดมินขอให้แก้ แล้วส่งตรวจใหม่) — API ตรวจสิทธิ์/ยอดขั้นต่ำ/ขอซ้ำเอง */
export async function submitTaxRequest(input: unknown, id?: string) {
    return run(async () => {
        const r = await (id ? taxApi.update(id, input) : taxApi.create(input));
        taxDone();
        return r.status; // pending = ทีมงานตรวจก่อน
    });
}
export async function cancelTaxRequest(id: string) {
    return run(async () => {
        await taxApi.cancel(id);
        return taxDone();
    });
}
export async function emailTaxInvoice(id: string) {
    return run(async () => {
        const result = await taxApi.sendInvoiceEmail(id);
        revalidatePath("/account/tax-invoices");
        return result;
    });
}
/** บันทึกข้อมูลภาษีจากหน้าข้อมูลส่วนตัว (มี id = แก้ชุดเดิม) */
export async function saveTaxProfile(input: unknown, id?: string) {
    return run(async () => {
        await taxApi.saveProfile(input, id);
        revalidatePath("/account");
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
    // จ่ายบิล: ยอด (บาท) + เลขอ้างอิงตามช่องของบิล
    bill_amount?: number;
    bill_ref1?: string;
    bill_ref2?: string;
    bill_ref3?: string;
    idempotency_key: string;
}) {
    return run(() => gameTopupApi.order(input));
}

/* ---------- กระเป๋าเงิน ---------- */
export async function requestTopupUpload(contentType: string) {
    return run(() => accountApi.topupUpload(contentType));
}

export async function submitTopup(input: { amount_satang: number; storage_path: string; request_id?: string; expected_fee_satang?: number }) {
    return run(async () => {
        const r = await accountApi.submitTopup(input);
        revalidatePath("/account/wallet");
        revalidatePath("/account/wallet/topup");
        return r;
    });
}

export async function startOnlineTopup(input: { method: "promptpay" | "truemoney"; amount_satang: number; request_id?: string; expected_fee_satang?: number }) {
    return run(() => accountApi.startOnlineTopup(input));
}

export async function quoteTopup(method: "bank" | "promptpay", amount_satang: number) {
    return run(() => accountApi.topupQuote({ method, amount_satang }));
}

export async function previewGiftTopup(giftUrl: string) {
    return run(() => accountApi.previewGiftTopup(giftUrl));
}

export async function submitGiftTopup(giftUrl: string, expectedFee: number) {
    return run(async () => {
        const result = await accountApi.submitGiftTopup(giftUrl, expectedFee);
        revalidatePath("/account/wallet");
        return result;
    });
}

export async function checkOnlineTopup(id: string) {
    return run(() => accountApi.onlineTopupStatus(id));
}
