"use server";

import { revalidatePath } from "next/cache";

import { premiumApi } from "@/lib/api/endpoints";
import { demoMode } from "@/lib/data";

import { type ActionResult, run } from "./result";

/**
 * Server Actions ของระบบแอปพรีเมียม → เรียก API /premium/* และ /admin/premium/*
 * (varinzxify-api/src/modules/premium/premium.controller.ts) — ตรวจสิทธิ์/เงิน/สต๊อกที่ API ทั้งหมด
 */
const demo = <T>(): ActionResult<T> | null =>
    demoMode ? { ok: false, code: "demo_mode", message: "โหมดตัวอย่าง: ตั้งค่า Supabase ก่อนเพื่อสั่งซื้อจริง" } : null;

/* ---------- หน้าร้าน ---------- */

/** ซื้อทันทีด้วยยอดเงิน (ไม่มีการจองสต๊อก) · idempotency_key เดิม = ได้ออเดอร์เดิม ไม่หักเงินซ้ำ */
export async function premiumBuy(input: {
    variant_id: string;
    quantity: number;
    inputs: Record<string, string>;
    idempotency_key: string;
}) {
    return demo<Awaited<ReturnType<typeof premiumApi.buy>>>() ?? run(() => premiumApi.buy(input));
}

/** ยอดพร้อมขาย + คิวรอ แบบสด (ปุ่มซื้อเปลี่ยนเป็น "สินค้าหมด" ทันที) → API GET /premium/products/:id */
export async function premiumStock(productId: string) {
    return run(async () =>
        (await premiumApi.product(productId)).map(({ variant_id, available, waiting }) => ({ variant_id, available, waiting })),
    );
}

/** ข้อมูลรับสินค้า (ถอดรหัสเมื่อกดดูเท่านั้น) — API คืน 404 ถ้าไม่ใช่เจ้าของออเดอร์ */
export async function premiumDelivery(orderId: string) {
    return run(() => premiumApi.delivery(orderId));
}

/** แจ้งเคลมหน่วยที่ใช้งานไม่ได้ → หน่วยเดิมรอตรวจ แล้วทีมงานส่งชุดใหม่ให้ (API POST /premium/units/:id/claim) */
export async function premiumClaim(unitId: string, reason: string) {
    return run(async () => {
        const r = await premiumApi.claim(unitId, reason);
        revalidatePath("/account/claims");
        return r;
    });
}

/* ---------- หลังบ้าน ---------- */

export async function savePremiumTemplate(id: string | null, input: unknown) {
    return run(async () => {
        const r = id ? await premiumApi.updateTemplate(id, input) : await premiumApi.createTemplate(input);
        revalidatePath("/admin/premium");
        return r;
    });
}

export async function deletePremiumTemplate(id: string) {
    return run(async () => {
        await premiumApi.deleteTemplate(id);
        revalidatePath("/admin/premium");
        return undefined;
    });
}

export async function savePremiumVariantSetup(variantId: string, input: unknown) {
    return run(async () => {
        const r = await premiumApi.saveVariantSetup(variantId, input);
        revalidatePath("/admin/premium");
        return r;
    });
}

/** เลือกชนิดข้อมูลครั้งแรกในหน้าจัดการสต๊อก (stock-type.tsx) · คงกฎและระยะเคลมเดิมของแพ็กเกจ */
export async function choosePremiumTemplate(variantId: string, templateId: string) {
    return run(async () => {
        const { variant, templates } = await premiumApi.variantSetup(variantId);
        const fields = templates.find((t) => t.id === templateId)?.fields as { kind: string }[] | undefined;
        return premiumApi.saveVariantSetup(variantId, {
            form_template_id: templateId,
            rule_set_ids: variant.rule_set_ids,
            // แม่แบบมีวันหมดอายุ → ลูกค้าใช้ได้ถึงวันที่แอดมินกรอกต่อบัญชี
            expiry_mode: fields?.some((f) => f.kind === "expires_at") ? "fixed" : variant.expiry_mode,
            claim_days: variant.claim_days,
        });
    });
}

export async function premiumRuleUsage(id: string) {
    return run(() => premiumApi.ruleUsage(id));
}

/** เพิ่มสต๊อกหลายฟอร์ม (dry_run = ดูสรุปก่อน) */
export async function savePremiumStock(input: unknown) {
    return run(() => premiumApi.saveStock(input));
}

export async function loadPremiumSet(id: string) {
    return run(() => premiumApi.set(id));
}

export async function updatePremiumSet(id: string, input: unknown) {
    return run(() => premiumApi.updateSet(id, input));
}

export async function pausePremiumSet(id: string, paused: boolean) {
    return run(() => premiumApi.pauseSet(id, paused));
}

/** แจ้งเตือนลูกค้าทุกคนที่ได้หน่วยจากชุดนี้ */
export async function notifyPremiumSet(id: string, input: { title: string; message: string }) {
    return run(() => premiumApi.notifySet(id, input));
}

export async function loadPremiumUnits(query: Record<string, string>) {
    return run(() => premiumApi.units(query));
}

/** ตารางสต๊อกทีละชิ้นของแพ็กเกจ (ค้นหา/กรอง/แบ่งหน้า) */
export async function loadPremiumItems(query: Parameters<typeof premiumApi.items>[0]) {
    return run(() => premiumApi.items(query));
}

/** ดึงชิ้นที่ยังไม่ขายออกมา (คืนข้อมูลเต็ม) แล้วเลิกขายทันที */
export async function withdrawPremiumStock(variantId: string, count: number) {
    return run(() => premiumApi.withdraw(variantId, count));
}

/** ลบทุกชิ้นที่ยังไม่ขายของแพ็กเกจ */
export async function clearPremiumStock(variantId: string) {
    return run(() => premiumApi.clearStock(variantId));
}

export async function loadPremiumReceipts(variantId: string) {
    return run(() => premiumApi.receipts(variantId));
}

export async function copyPremiumProduct(productId: string) {
    return run(async () => {
        const r = await premiumApi.copyProduct(productId);
        revalidatePath("/admin/products");
        return r;
    });
}

/* ---------- หลังบ้าน ระยะ 2 (งานค้าง /admin/premium?tab=work) ---------- */

/** แอดมินส่งจอใหม่แทนจอที่ลูกค้าแจ้งเคลม (unit_id ว่าง = ระบบเลือกจอว่างให้) */
export async function replacePremiumClaim(id: string, input: { unit_id?: string | null; note?: string }) {
    return run(async () => {
        const r = await premiumApi.replaceClaim(id, input);
        revalidatePath("/admin/premium");
        return r;
    });
}

/** ไม่อนุมัติเคลม (จอเดิมกลับมาให้ลูกค้าใช้ + แจ้งเหตุผล) */
export async function rejectPremiumClaim(id: string, note: string) {
    return run(async () => {
        const r = await premiumApi.rejectClaim(id, note);
        revalidatePath("/admin/premium");
        return r;
    });
}

/** อัปเดตหลายจอพร้อมกัน: pause | resume | reviewed | void */
export async function bulkPremiumUnits(input: { ids: string[]; action: string; note?: string }) {
    return run(async () => {
        const r = await premiumApi.bulkUnits(input);
        revalidatePath("/admin/premium");
        return r;
    });
}

/** ส่งแจ้งเตือน/อีเมลของออเดอร์เดิมใหม่ (ไม่หักเงิน ไม่ตัดสต๊อกซ้ำ) */
export async function retryPremiumOutbox(id: string) {
    return run(async () => {
        const r = await premiumApi.retryOutbox(id);
        revalidatePath("/admin/premium");
        return r;
    });
}

/* ---------- ระยะ 3: จ่ายตรง QR/บัตร · ต่ออายุ · รายการรอส่ง · ผู้ให้บริการ · Telegram ---------- */

/** จ่ายตรงด้วย QR พร้อมเพย์ / บัตร (Omise) → API POST /premium/buy-direct · ไม่จองสต๊อก ตัดตอนเงินเข้า */
export async function premiumBuyDirect(input: Parameters<typeof premiumApi.buyDirect>[0]) {
    return demo<Awaited<ReturnType<typeof premiumApi.buyDirect>>>() ?? run(() => premiumApi.buyDirect(input));
}

/** ต่ออายุจอเดิมด้วยยอดเงิน → API POST /premium/units/:id/renew (key เดิม = ไม่หักซ้ำ) */
export async function premiumRenew(unitId: string, idempotencyKey: string) {
    return run(async () => {
        const r = await premiumApi.renew(unitId, idempotencyKey);
        revalidatePath("/account/packages");
        return r;
    });
}

/** หลังบ้าน: ส่งรายการที่จ่ายแล้วแต่รอของ/รอผู้ให้บริการ "ตอนนี้" */
export async function fulfilPremiumItem(itemId: string) {
    return run(async () => {
        const r = await premiumApi.fulfilItem(itemId);
        revalidatePath("/admin/premium");
        return r;
    });
}

/** หลังบ้าน: คืนเป็นยอดเงินให้รายการที่ส่งไม่ได้ */
export async function refundPremiumItem(itemId: string, note?: string) {
    return run(async () => {
        const r = await premiumApi.refundItem(itemId, note);
        revalidatePath("/admin/premium");
        return r;
    });
}

/** หลังบ้าน: ตัวเชื่อมผู้ให้บริการ (สร้าง/แก้/ลบ) */
export async function savePremiumProvider(id: string | null, input: unknown) {
    return run(async () => {
        const r = id ? await premiumApi.updateProvider(id, input) : await premiumApi.createProvider(input);
        revalidatePath("/admin/premium");
        return r;
    });
}

export async function deletePremiumProvider(id: string) {
    return run(async () => {
        await premiumApi.deleteProvider(id);
        revalidatePath("/admin/premium");
        return undefined;
    });
}

/** หลังบ้าน: รายงานช่วงวันที่เลือก (แท็บ รายงาน) */
export async function loadPremiumReport(query: { from?: string; to?: string }) {
    return run(() => premiumApi.report(query));
}

/** ปุ่ม "ส่งข้อความทดสอบ" ที่ /admin/settings/telegram */
export async function testTelegram() {
    return run(() => premiumApi.telegramTest());
}

export async function updateTelegramToken(token: string) {
    return run(() => premiumApi.saveTelegramToken(token));
}

/** ลบโทเคนที่ร้านบันทึกไว้ (เปลี่ยนบอต) */
export async function removeTelegramToken() {
    return run(() => premiumApi.removeTelegramToken());
}

/** ปุ่ม "ค้นหาห้อง": ห้องที่บอตได้รับข้อความล่าสุด */
export async function findTelegramChats() {
    return run(() => premiumApi.telegramChats());
}

/** ปุ่ม "ใช้ห้องนี้": API ส่งข้อความยืนยัน → บันทึก Chat ID + เปิดแจ้งเตือน */
export async function chooseTelegramChat(chatId: string) {
    return run(async () => {
        const result = await premiumApi.useTelegramChat(chatId);
        revalidatePath("/admin/settings/telegram");
        return result;
    });
}
