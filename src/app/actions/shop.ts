"use server";

import { revalidatePath } from "next/cache";

import { accountApi, fontApi, mailCodeApi, shopApi } from "@/lib/api/endpoints";
import { ensureCartToken } from "@/lib/cart-owner";
import { demoMode, getActivity } from "@/lib/data";

import { type ActionResult, run } from "./result";

/**
 * Server Actions ของหน้าร้าน: รับคำขอจากฟอร์ม → เรียก API → แปลงผลลัพธ์ (ไม่มี business logic ที่นี่)
 * Next ตรวจ Origin ของ Server Action ให้อัตโนมัติ (กัน CSRF) · API จำกัดความถี่และตรวจสิทธิ์
 */
function demoGuard<T>(): ActionResult<T> | null {
    return demoMode ? { ok: false, code: "demo_mode", message: "โหมดตัวอย่าง: ตั้งค่า Supabase ก่อนเพื่อสั่งซื้อจริง" } : null;
}

const paymentRedirect = (r: { order_id: string; next: { type: string; url?: string } }) =>
    r.next.type === "redirect" && r.next.url ? r.next.url : `/payment?order=${r.order_id}`;

export async function addToCart(input: {
    variant_id: string;
    quantity?: number;
    player_uid?: string;
    player_server?: string;
    upgrade_license_id?: string;
}) {
    return (
        demoGuard<number>() ??
        run(async () => {
            await ensureCartToken();
            const cart = await shopApi.addToCart({ quantity: 1, ...input });
            revalidatePath("/", "layout");
            return cart.count;
        })
    );
}

export async function updateCartItem(input: { item_id: string; quantity: number }) {
    return (
        demoGuard() ??
        run(async () => {
            await shopApi.updateCart(input);
            revalidatePath("/", "layout");
            return undefined;
        })
    );
}

/** ปรับตะกร้าตามของที่มี: หมด/ปิดขาย = เอาออก · เหลือไม่ครบ = ลดจำนวน ← ปุ่มในหน้าตะกร้า cart-fix.tsx */
export async function fixCart(lines: { id: string; left: number }[]) {
    return (
        demoGuard() ??
        run(async () => {
            try {
                for (const l of lines) await shopApi.updateCart({ item_id: l.id, quantity: l.left });
            } finally {
                revalidatePath("/", "layout");
            }
        })
    );
}

// ล้างตะกร้าทั้งหมด (ปุ่มในลิ้นชักตะกร้า cart-drawer.tsx) → ตั้งจำนวน 0 ทีละรายการผ่าน API /cart
export async function clearCart() {
    return (
        demoGuard() ??
        run(async () => {
            const { lines } = await shopApi.cart();
            try {
                for (const { id } of lines) await shopApi.updateCart({ item_id: id, quantity: 0 });
            } finally {
                revalidatePath("/", "layout");
            }
        })
    );
}

export async function previewCoupon(input: { code: string }) {
    return demoGuard<{ valid: boolean; discount_satang: number }>() ?? run(() => shopApi.previewCoupon(input));
}

export async function checkout(input: unknown) {
    return (
        demoGuard<{ order_id: string; redirect: string }>() ??
        run(async () => {
            const result = await shopApi.checkout(input);
            revalidatePath("/", "layout");
            return { order_id: result.order_id, redirect: paymentRedirect(result) };
        })
    );
}

export async function getPaymentStatus(orderId: string) {
    return run(() => shopApi.paymentStatus(orderId));
}

/** คำสั่งซื้อที่เพิ่งจ่าย → พิมพ์ใบสรุปในหน้า /payment (payment-status.tsx) · เจ้าของบัญชีเท่านั้น คนที่ไม่ล็อกอินได้ ok: false */
export async function getPaidOrder(orderId: string) {
    return run(() => accountApi.order(orderId));
}

export async function lookupOrder(input: { order_no: string; email: string }) {
    return demoGuard<Awaited<ReturnType<typeof shopApi.lookupOrder>>>() ?? run(() => shopApi.lookupOrder(input));
}

export async function requestSlipUpload(input: { payment_id: string; content_type: string }) {
    return run(() => shopApi.slipUpload(input));
}

export async function submitSlip(input: unknown) {
    return run(() => shopApi.submitSlip(input));
}

export async function redeemReward(input: { reward_id: string; request_key: string }) {
    return (
        demoGuard<{ redemption_id: string }>() ??
        run(async () => {
            const r = await shopApi.redeemReward(input);
            revalidatePath("/rewards");
            return r;
        })
    );
}

export async function buyMembership(input: { plan_code: string; payment_method: string }) {
    return (
        demoGuard<{ redirect: string }>() ??
        run(async () => ({ redirect: paymentRedirect(await shopApi.buyMembership(input)) }))
    );
}

export async function createTicket(input: unknown) {
    return demoGuard<{ ticket_no: string }>() ?? run(() => shopApi.createTicket(input));
}

export async function submitReview(input: unknown) {
    return demoGuard<{ id: string }>() ?? run(() => shopApi.submitReview(input));
}

/** แถบวิ่งหน้าร้านดึงไทม์ไลน์ใหม่ทุก ~20 วินาที */
export async function fetchActivity(limit = 20) {
    return getActivity(limit);
}

/** ค้นรหัส/ลิงก์ยืนยันล่าสุดจากอีเมลของร้าน (หน้า /code) → API POST /mail-codes/lookup (จำกัด 6 ครั้ง/นาที) */
export async function lookupMailCode(input: { service: string; email: string }) {
    return run(() => mailCodeApi.lookup(input));
}

/** ตั้งชื่อบุคคล/บริษัทบนใบรับรองฟอนต์ (ตั้งได้ครั้งเดียว) → API PATCH /fonts/licenses/:id/holder (modules/fonts) */
export async function setFontHolder(licenseId: string, holderName: string) {
    return (
        demoGuard<undefined>() ??
        run(async () => {
            await fontApi.setHolder(licenseId, holderName);
            revalidatePath("/account/fonts");
            return undefined;
        })
    );
}

/** ตัวเลือกอัปเกรดสิทธิ์ของใบฟอนต์ + ราคาส่วนต่าง → API GET /fonts/licenses/:id/upgrades (modules/fonts) */
export async function fontUpgradeOptions(licenseId: string) {
    return demoGuard<Awaited<ReturnType<typeof fontApi.upgrades>>>() ?? run(() => fontApi.upgrades(licenseId));
}

/** ลิงก์ไฟล์ฟอนต์ + ใบอนุญาต PDF พร้อมกัน (ปุ่มเดียวโหลดทั้งคู่ ← my-fonts.tsx) → API GET /fonts/licenses/:id/files (modules/fonts) */
export async function fontFiles(licenseId: string) {
    return demoGuard<Awaited<ReturnType<typeof fontApi.files>>>() ?? run(() => fontApi.files(licenseId));
}
