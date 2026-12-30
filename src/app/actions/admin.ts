"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { adminApi, fontApi, gameTopupApi, mailCodeApi, taxApi, type WepayTab } from "@/lib/api/endpoints";

import type { CreditRules } from "@api/modules/wallet/credit-rules";

import { run } from "./result";

/**
 * Server Actions ของหลังบ้าน — เรียก API ซึ่งตรวจสิทธิ์ทุกครั้ง (ไม่เชื่อการซ่อนเมนู)
 * Next ตรวจ Origin ของ Server Action ให้ (กัน CSRF) และ audit log บันทึกที่ฐานข้อมูล
 */
const done = (path?: string) => {
    if (path) revalidatePath(path);
    return undefined;
};

/** เปิดรายชื่อจากการ์ดยอดคงเหลือ โดย API ตรวจสิทธิ์รายงาน การเงิน และข้อมูลลูกค้าทุกหน้า */
export async function dashboardBalances(page: number) {
    return run(() => adminApi.balanceHolders(page));
}

export async function saveSections(rows: { key: string; enabled: boolean; sort: number }[]) {
    return run(async () => {
        await adminApi.saveSections(rows);
        revalidatePath("/", "layout");
        return undefined;
    });
}

export async function saveSetting(key: string, value: unknown) {
    return run(async () => {
        await adminApi.saveSetting(key, value);
        revalidatePath("/", "layout");
        return undefined;
    });
}

// ส่งแบบ FormData เพื่อให้คีย์ไม่แสดงในอาร์กิวเมนต์ที่ Next บันทึกตอนพัฒนา
export async function saveNethinatConnection(form: FormData) {
    return run(async () => {
        const key = form.get("api_key");
        return adminApi.saveNethinatKey(typeof key === "string" ? key : "");
    });
}

export async function testNethinatConnection() {
    return run(() => adminApi.testNethinatConnection());
}

export async function readNethinatCredit() {
    return run(() => adminApi.nethinatBalance());
}

/**
 * สลับผู้ให้บริการ QR เติมเครดิต (การ์ด money/qr-switch.tsx)
 * อ่านค่าล่าสุดจาก API ก่อน แล้วเปลี่ยนเฉพาะผู้ให้บริการกับชื่อผู้รับ ค่าอื่นใน payment_info คงเดิม
 */
export async function switchCreditQr(provider: CreditRules["qr_provider"], receiverName: string) {
    return run(async () => {
        const current = (await adminApi.setting("payment_info")) as { wallet_credit?: Partial<CreditRules> };
        await adminApi.saveSetting("payment_info", {
            ...current,
            wallet_credit: { ...current.wallet_credit, qr_provider: provider, receiver_name: receiverName.trim() },
        });
        revalidatePath("/", "layout");
        return undefined;
    });
}

/**
 * บันทึกช่องทางและบัญชีรับเงิน (payment-info-editor.tsx)
 * รวมกับค่าล่าสุดจาก API ก่อนบันทึก → หน้าที่เปิดค้างไว้ไม่ย้อนผู้ให้บริการ QR/ชื่อผู้รับที่ตั้งใน money/qr-switch.tsx
 */
export async function savePaymentInfo(value: { wallet_credit: Partial<CreditRules> } & Record<string, unknown>) {
    return run(async () => {
        const current = (await adminApi.setting("payment_info")) as { wallet_credit?: Partial<CreditRules> };
        await adminApi.saveSetting("payment_info", {
            ...current,
            ...value,
            wallet_credit: { ...current.wallet_credit, ...value.wallet_credit },
        });
        revalidatePath("/", "layout");
        return undefined;
    });
}

export async function saveFeelFreePay(form: FormData) {
    return run(async () => {
        const token = form.get("token");
        const queryKey = form.get("query_key");
        await adminApi.saveFeelFreePay({
            token: typeof token === "string" ? token.trim() || undefined : undefined,
            query_key: typeof queryKey === "string" ? queryKey.trim() || undefined : undefined,
        });
        return done("/admin/money");
    });
}

export async function setFeelFreePayEnabled(enabled: boolean) {
    return run(async () => {
        await adminApi.saveFeelFreePay({ enabled });
        return done("/admin/money");
    });
}

export async function checkFeelFreePay(orderId: string) {
    return run(async () => {
        await adminApi.checkFeelFreePay(orderId);
        return done(`/admin/orders/${orderId}`);
    });
}

/* ---------- CRUD ทั่วไป ---------- */
export async function saveResource(key: string, input: unknown, id?: string) {
    return run(async () => {
        const r = await adminApi.saveResource(key, input, id);
        revalidatePath("/", "layout");
        return r;
    });
}

/** สวิตช์ในตารางหลังบ้าน (เช่น หมวดหมู่ แสดง/ซ่อน) — bind key/id/field ฝั่งเซิร์ฟเวอร์ */
export async function toggleResource(key: string, id: string, field: string, value: boolean) {
    return run(async () => {
        const r = await adminApi.toggleResource(key, id, field, value);
        revalidatePath(`/admin/r/${key}`);
        revalidatePath("/", "layout");
        return r;
    });
}

export async function deleteResource(key: string, id: string) {
    return run(async () => {
        await adminApi.deleteResource(key, id);
        return done(`/admin/r/${key}`);
    });
}

/* ---------- สินค้า ---------- */
export async function saveProduct(input: unknown, id?: string) {
    return run(async () => adminApi.saveProduct(input, id));
}
/** จัดลำดับสินค้า (admin/product-sort-sheet.tsx) · categoryId = null → สินค้าแนะนำหน้าแรก */
export async function loadProductOrder(categoryId: string | null) {
    return run(() => adminApi.productOrder(categoryId));
}
export async function reorderProducts(ids: string[], categoryId: string | null) {
    return run(async () => {
        await adminApi.reorderProducts(ids, categoryId);
        revalidatePath("/admin/products");
        revalidatePath("/", "layout");
    });
}
/** กลับไปเรียงตามยอดขาย (ล้างลำดับที่จัดเองของกลุ่มนั้น) */
export async function resetProductOrder(categoryId: string | null) {
    return run(async () => {
        await adminApi.resetProductOrder(categoryId);
        revalidatePath("/admin/products");
        revalidatePath("/", "layout");
    });
}
export async function archiveProduct(id: string) {
    return run(async () => {
        await adminApi.archiveProduct(id);
        revalidatePath("/admin/products");
        revalidatePath("/admin/fonts");
        revalidatePath("/", "layout");
    });
}
export async function setProductStatus(id: string, status: "active" | "draft") {
    return run(async () => {
        const r = await adminApi.setProductStatus(id, status);
        revalidatePath("/admin/products");
        revalidatePath("/admin/fonts"); // สวิตช์เปิด/ปิดขายในหน้าสต๊อกฟอนต์ใช้ตัวเดียวกัน
        revalidatePath("/", "layout");
        return r;
    });
}
export async function setVariantActive(id: string, active: boolean, productId: string) {
    return run(async () => {
        const r = await adminApi.setVariantActive(id, active);
        revalidatePath(`/admin/products/${productId}`);
        revalidatePath("/", "layout");
        return r;
    });
}
/** ปุ่ม «ลบ» / «กู้คืน» ของตัวเลือกสินค้า (product-editor.tsx) */
export async function removeVariant(id: string, productId: string) {
    return run(async () => {
        const r = await adminApi.removeVariant(id);
        revalidatePath(`/admin/products/${productId}`);
        revalidatePath("/", "layout");
        return r;
    });
}
export async function restoreVariant(id: string, productId: string) {
    return run(async () => {
        const r = await adminApi.restoreVariant(id);
        revalidatePath(`/admin/products/${productId}`);
        return r;
    });
}
/** สวิตช์เปิดขาย/ซ่อน: เปิด = active, ปิด = draft */
export async function toggleProduct(id: string, onSale: boolean) {
    return setProductStatus(id, onSale ? "active" : "draft");
}
export async function listMedia(page:number,q:string){return run(()=>adminApi.media(page,q));}
export async function saveMedia(input:{path:string;folder:string;label:string}){return run(()=>adminApi.saveMedia(input));}
export async function moveMedia(input:{path:string;folder:string}){return run(()=>adminApi.moveMedia(input));}

export async function assetUpload(kind: "branding" | "banner" | "library", contentType: string) {
    return run(() => adminApi.assetUpload(kind, contentType));
}
export async function productImageUpload(productId: string, contentType: string) {
    return run(async () => adminApi.productImageUpload(productId, contentType));
}
export async function productImageAttach(productId: string, path: string, alt?: string) {
    return run(async () =>
        done((await adminApi.productImageAttach(productId, path, alt), `/admin/products/${productId}`)),
    );
}
export async function productImageRemove(imageId: string, productId: string) {
    return run(async () => done((await adminApi.productImageRemove(imageId), `/admin/products/${productId}`)));
}

/* ---------- สต๊อก ---------- */
async function importStock(variantId: string, lines: string, batch?: string) {
    return run(async () => {
        const rows = lines
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
            .map((secret) => ({ secret }));
        const r = await adminApi.importStock({ variant_id: variantId, batch_label: batch || undefined, rows });
        revalidatePath("/admin/inventory");
        return r;
    });
}
async function importStockCsv(variantId: string, csv: string, batch?: string) {
    return run(async () => {
        const r = await adminApi.importStockCsv(variantId, csv, batch);
        revalidatePath("/admin/inventory");
        return r;
    });
}
async function setStockCounter(variantId: string, value: number | null) {
    return run(async () => done((await adminApi.setStockCounter(variantId, value), "/admin/inventory")));
}
async function voidStock(variantId: string, count: number) {
    return run(async () => {
        const r = await adminApi.voidStock(variantId, count);
        revalidatePath("/admin/inventory");
        return r;
    });
}

/* ---------- คำสั่งซื้อ / ชำระเงิน ---------- */
async function deliverManually(orderItemId: string, secret: string, orderId: string) {
    return run(async () => done((await adminApi.deliverManually(orderItemId, secret), `/admin/orders/${orderId}`)));
}
export async function confirmFontEmailSent(itemId: string, orderId: string) {
    return run(async () => done((await adminApi.confirmFontEmailSent(itemId), `/admin/orders/${orderId}`)));
}
export async function cancelOrder(orderId: string) {
    return run(async () => done((await adminApi.cancelOrder(orderId), `/admin/orders/${orderId}`)));
}
export async function resendReceipt(orderId: string) {
    return run(async () => {
        await adminApi.resendReceipt(orderId);
        return undefined;
    });
}
export async function reviewSlip(slipId: string, decision: "approve" | "reject", note?: string) {
    return run(async () => done((await adminApi.reviewSlip({ slip_id: slipId, decision, note }), "/admin/payments")));
}
export async function slipImageUrl(path: string) {
    return run(async () => adminApi.slipUrl(path));
}
async function refundPayment(input: unknown, orderId: string) {
    return run(async () => done((await adminApi.refund(input), `/admin/orders/${orderId}`)));
}

/* ---------- ลูกค้า / รีวิว / ซัพพอร์ต / รางวัล ---------- */
async function adjustStars(userId: string, delta: number, note: string) {
    return run(async () => done((await adminApi.adjustStars(userId, delta, note), `/admin/customers/${userId}`)));
}
/** รีวิวที่ตรวจแล้ว: สวิตช์ แสดง/ซ่อน หน้าเว็บ */
export async function setReviewVisible(id: string, visible: boolean) {
    return run(async () => {
        const r = await adminApi.reviewVisibility(id, visible ? "published" : "rejected");
        revalidatePath("/admin/reviews");
        revalidatePath("/", "layout");
        return r;
    });
}
export async function pinReview(id: string, pinned: boolean) {
    return run(async () => {
        const r = await adminApi.reviewPin(id, pinned);
        revalidatePath("/admin/reviews");
        revalidatePath("/", "layout");
        return r;
    });
}
export async function replyReview(id: string, values: Record<string, string>) {
    return run(async () => {
        const r = await adminApi.reviewReply(id, values.reply ?? "");
        revalidatePath("/admin/reviews");
        revalidatePath("/", "layout");
        return r;
    });
}

export async function moderateReview(id: string, decision: "published" | "rejected") {
    return run(async () => done((await adminApi.moderateReview(id, decision), "/admin/reviews")));
}
async function replyTicket(id: string, body: string) {
    return run(async () => done((await adminApi.replyTicket(id, body), `/admin/support/${id}`)));
}
async function setTicketStatus(id: string, status: string) {
    return run(async () => done((await adminApi.setTicketStatus(id, status), `/admin/support/${id}`)));
}
async function setClaimStatus(
    claimId: string,
    status: "reviewing" | "approved" | "replaced" | "refunded" | "rejected",
    note: string,
    ticketId: string,
) {
    return run(async () => done((await adminApi.setClaimStatus(claimId, status, note), `/admin/support/${ticketId}`)));
}
export async function setRedemption(id: string, status: "fulfilled" | "cancelled") {
    return run(async () => done((await adminApi.setRedemption(id, status), "/admin/redemption")));
}
async function broadcast(input: unknown) {
    return run(async () => adminApi.broadcast(input));
}

/* ---------- พนักงาน / สิทธิ์ ---------- */
export async function grantRole(customerCode: string, role: "admin" | "secretary" | "staff", grant: boolean) {
    return run(async () => done((await adminApi.grantRole(customerCode, role, grant), "/admin/staff")));
}
export async function setRolePermission(role: string, permission: string, grant: boolean) {
    return run(async () => done((await adminApi.setRolePermission(role, permission, grant), "/admin/permissions")));
}

/* ---------- ตัวแปลงสำหรับ ActionForm (รับค่าเป็น object จากฟอร์ม) ---------- */
type V = Record<string, string>;
export async function deliverForm(orderItemId: string, orderId: string, v: V) {
    return deliverManually(orderItemId, v.secret ?? "", orderId);
}
export async function refundForm(paymentId: string, orderId: string, v: V) {
    return refundPayment(
        { payment_id: paymentId, amount_satang: Math.round(Number(v.amount) * 100), reason: v.reason },
        orderId,
    );
}
export async function rejectSlipForm(slipId: string, v: V) {
    return reviewSlip(slipId, "reject", v.note || undefined);
}
const customerPath = (id: string) => `/admin/customers/${id}`;
export async function updateCustomerForm(id: string, v: V) {
    return run(async () =>
        done(
            // แอดมินแก้ได้ทุกช่อง รวมชื่อผู้ใช้ (API profileAdminUpdate · บันทึกประวัติ source admin)
            (await adminApi.updateCustomer(id, {
                username: v.username || null,
                display_name: v.display_name,
                first_name: v.first_name || null,
                last_name: v.last_name || null,
                email: v.email,
                phone: v.phone || null,
                birth_date: v.birth_date || null,
                gender: v.gender || null,
                line_id: v.line_id || null,
                facebook_url: v.facebook_url || null,
            }),
            customerPath(id)),
        ),
    );
}
/** ลบรูปโปรไฟล์ลูกค้า (รูปไม่เหมาะสม) → DELETE /admin/customers/:id/avatar */
export async function removeCustomerAvatar(id: string) {
    return run(async () => done((await adminApi.removeCustomerAvatar(id), customerPath(id))));
}
export async function customerPasswordForm(id: string, v: V) {
    return run(async () => done((await adminApi.customerPassword(id, v.password ?? ""), customerPath(id))));
}
export async function banCustomerForm(id: string, v: V) {
    return run(async () => done((await adminApi.banCustomer(id, v.reason ?? ""), customerPath(id))));
}
export async function unbanCustomer(id: string) {
    return run(async () => done((await adminApi.unbanCustomer(id), customerPath(id))));
}
/** ตั้งตำแหน่งสมาชิก (ลูกค้า/ตัวแทน/เลขา/แอดมิน) → API PUT /admin/customers/:id/role */
export async function setCustomerRole(id: string, role: "customer" | "reseller" | "secretary" | "admin") {
    return run(async () => {
        await adminApi.setCustomerRole(id, role);
        revalidatePath(customerPath(id));
        revalidatePath("/admin/customers");
        revalidatePath("/admin/staff");
    });
}
/** ลบสมาชิก (ข้อมูลส่วนตัวหาย เข้าสู่ระบบไม่ได้ · ออเดอร์/ประวัติเงินยังอยู่) → API DELETE /admin/customers/:id */
export async function deleteCustomer(id: string) {
    return run(async () => {
        await adminApi.deleteCustomer(id);
        revalidatePath("/admin/customers");
        revalidatePath("/admin");
    });
}
/** ข้อมูลในแผงจัดการสมาชิก (member-manage.tsx) · ยอดเติมเงินโหลดไม่ได้ = null ส่วนอื่นยังใช้งานได้ */
export async function memberSummary(id: string) {
    return run(async () => {
        const [c, topups, adjustments] = await Promise.all([
            adminApi.customer(id),
            adminApi.customerTopups(id).catch(() => null),
            // ทีมงานเพิ่ม/หักเงินล่าสุด + ชื่อคนทำ
            adminApi.customerWallet(id, { manual: 1, pageSize: 8 }).catch(() => null),
        ]);
        return {
            balance_satang: Number(c.profile.balance_satang),
            roles: c.roles,
            spent_satang: c.spent.total,
            coupons: c.coupons,
            topups,
            adjustments: adjustments?.items ?? null,
        };
    });
}
/**
 * ฟอร์มปรับยอดเงินในหน้าลูกค้า (/admin/customers/[id]) → API POST /admin/customers/:id/balance
 * direction: plus = เพิ่มจำนวนเงิน · credit = คืนเครดิต (บันทึกเป็น refund) · minus = หักเงิน · หมายเหตุไม่บังคับ
 */
export async function adjustBalanceForm(id: string, v: V) {
    const sign = v.direction === "minus" ? -1 : 1;
    const kind = v.direction === "credit" ? "refund" : "adjust";
    return run(async () => {
        const r = await adminApi.adjustBalance(id, sign * Math.round(Number(v.amount) * 100), v.note, kind);
        revalidatePath(customerPath(id));
        revalidatePath("/admin");
        return { balance_baht: r.balance_satang / 100 };
    });
}
/**
 * ตั้งยอดเงินใหม่ของลูกค้า (หน้า /admin/customers/[id] · balance-editor.tsx) → API POST /admin/customers/:id/balance
 * ระบบคำนวณส่วนต่างเอง (เพิ่ม/หัก) · credit = นับเป็นคืนเครดิต (เฉพาะตอนเพิ่ม) · หมายเหตุไม่บังคับ
 */
export async function setCustomerBalance(
    id: string,
    input: { set_satang: number; expected_satang: number; credit: boolean; note?: string },
) {
    return run(async () => {
        const r = await adminApi.setBalance(id, input);
        revalidatePath(customerPath(id));
        revalidatePath("/admin/customers");
        revalidatePath("/admin");
        return { balance_satang: r.balance_satang };
    });
}
export async function reviewTopup(topupId: string, decision: "approve" | "reject", note?: string) {
    return run(async () => done((await adminApi.reviewTopup({ topup_id: topupId, decision, note }), "/admin/wallet")));
}
export async function approveBankCredit(topupId: string, values: Record<string, string>) {
    return run(async () => {
        await adminApi.reviewTopup({
            topup_id: topupId, decision: "approve", note: values.note,
            trans_ref: values.trans_ref, receiver_account: values.receiver_account,
            verified_amount_satang: Math.round(Number(values.amount) * 100),
            transferred_at: `${values.transferred_at}:00+07:00`,
        });
        return done("/admin/wallet");
    });
}

export async function reviewCreditQr(id: string, values: Record<string, string>) {
    return run(async () => {
        await adminApi.reviewCreditQr(id, values.note ?? "");
        return done("/admin/wallet");
    });
}
/** ส่งอีเมลทดสอบ (การ์ด อีเมลถึงลูกค้า ในหน้าตั้งค่าระบบ) → API POST /admin/email/test */
export async function testEmail(to: string) {
    return run(() => adminApi.emailTest(to));
}
/** ลบสลิป/ประวัติเก่าตอนนี้ (ตามค่าตั้ง retention) → API POST /admin/retention/run */
export async function runRetentionNow() {
    return run(async () => {
        const r = await adminApi.retentionRun();
        revalidatePath("/admin/storage");
        return r;
    });
}
/** ตรวจคำขอใบกำกับภาษี: อนุมัติ (ออกเลขที่+ส่งอีเมล) / ขอแก้ไข / ปฏิเสธ → API /admin/tax/requests/:id/review */
export async function reviewTaxRequest(
    id: string,
    input: { decision: "approve" | "changes" | "reject"; item?: string; note?: string },
) {
    return run(async () => {
        const r = await taxApi.review(id, input);
        revalidatePath("/admin/tax");
        revalidatePath("/admin");
        return r;
    });
}
/** ค้นใบเสร็จก่อนออกใบกำกับให้ลูกค้า → API GET /admin/tax/receipt */
export async function findTaxReceipt(receiptNo: string) {
    return run(() => taxApi.receiptForStaff(receiptNo));
}
/** ทีมงานออกใบกำกับเต็มรูปให้ลูกค้า → API POST /admin/tax/issue */
export async function issueTaxInvoice(receiptNo: string, buyer: unknown) {
    return run(async () => {
        const r = await taxApi.issueForCustomer({ ...(buyer as object), receipt_no: receiptNo });
        revalidatePath("/admin/tax");
        return r;
    });
}
/** เปิดให้ลูกค้าขอใบกำกับย้อนหลังเฉพาะใบเสร็จนี้ → API POST /admin/tax/late-requests */
export async function allowLateTaxRequest(receiptNo: string) {
    return run(() => taxApi.allowLate(receiptNo));
}
/** ยกเลิกใบกำกับที่ออกแล้ว (ใบเดิมเก็บไว้ ลูกค้าขอใหม่ได้) → API POST /admin/tax/requests/:id/void */
export async function voidTaxInvoice(id: string, reason: string) {
    return run(async () => {
        const r = await taxApi.void(id, reason);
        revalidatePath("/admin/tax");
        revalidatePath("/admin");
        return r;
    });
}
export async function resendTaxInvoice(id: string) {
    return run(async () => done((await taxApi.resend(id), "/admin/tax")));
}
export async function rejectTopupForm(topupId: string, v: V) {
    return reviewTopup(topupId, "reject", v.note || undefined);
}
export async function adjustStarsForm(userId: string, v: V) {
    return adjustStars(userId, Number(v.delta), v.note ?? "");
}
export async function replyTicketForm(id: string, v: V) {
    return replyTicket(id, v.body ?? "");
}
export async function ticketStatusForm(id: string, v: V) {
    return setTicketStatus(id, v.status ?? "");
}
export async function claimForm(claimId: string, ticketId: string, v: V) {
    return setClaimStatus(
        claimId,
        v.status as "reviewing" | "approved" | "replaced" | "refunded" | "rejected",
        v.note ?? "",
        ticketId,
    );
}
export async function stockImportForm(variantId: string, v: V) {
    return v.mode === "csv"
        ? importStockCsv(variantId, v.lines ?? "", v.batch)
        : importStock(variantId, v.lines ?? "", v.batch);
}
export async function runGameDeliveryQueue() {
    return run(async () => {
        await adminApi.runGameDelivery();
        revalidatePath("/admin/game-delivery");
    });
}
/* ---------- เติมเกม wePAY (หน้า /admin/game-topup และ /admin/game-delivery) ---------- */
export async function importTopupBatch(input:{companies:string[]; category_id:string; type:WepayTab; status:"active"|"draft"}) {
    return run(()=>gameTopupApi.importBatch(input));
}
/** นำเข้า/อัปเดตเกมจาก wePAY เป็นสินค้า → API POST /admin/game-topup/import */
export async function importGameTopup(input: {
    type?: WepayTab;
    company_id: string;
    category_id?: string;
    markup_percent?: number;
    /** ค่ายที่มีเกิน 30 ยอด: ยอด (บาท) ที่เลือกขาย */
    amounts?: number[];
    status?: "draft" | "active";
}) {
    return run(async () => {
        const r = await gameTopupApi.importGame(input);
        revalidatePath("/admin/game-topup");
        return r;
    });
}
/** ตั้งกฎกำไร (ทั้งประเภท company_id "*" หรือรายค่าย) → API PUT /admin/game-topup/pricing (คำนวณราคาใหม่ทันที) */
export async function saveTopupPricing(
    input:
        | {
              type: WepayTab;
              company_id: string;
              mode: "cost_plus" | "face_plus";
              markup_percent: number;
              markup_baht: number;
              round: "none" | "baht" | "five";
              cap_at_face: boolean;
              agent_markup_percent?: number | null;
              agent_markup_baht?: number | null;
          }
        | { type: WepayTab; company_id: string; reset: true },
) {
    return run(async () => {
        const r = await gameTopupApi.savePricing(input);
        revalidatePath("/admin/game-topup");
        return r;
    });
}
/** สลับช่องทางเติมรายเกม wePAY ↔ เซลล์ Garena → API PUT /admin/game-topup/route */
export async function saveTopupRoute(input: { company_ids: string[]; route: "wepay" | "seller" }) {
    return run(async () => {
        const r = await gameTopupApi.saveRoute(input);
        revalidatePath("/admin/game-topup");
        return r;
    });
}
/** กรอกส่วนลด wePAY เอง (null = ล้าง ให้ซิงก์เรียนรู้ใหม่) → API PUT /admin/game-topup/rates */
export async function saveTopupRate(input: { type: WepayTab; company_id: string; discount_percent: number | null }) {
    return run(async () => {
        const r = await gameTopupApi.saveRate(input);
        revalidatePath("/admin/game-topup");
        return r;
    });
}
/** ซิงก์ราคาจาก wePAY ตอนนี้ (ปกติ cron ทุก 10 นาที) → API POST /admin/game-topup/sync */
export async function syncTopupPrices() {
    return run(async () => {
        const r = await gameTopupApi.sync();
        revalidatePath("/admin/game-topup");
        return r;
    });
}
/** งานเติมเกมที่ค้างตรวจ: ลองใหม่ / ยืนยันสำเร็จ / คืนเงิน → API POST /admin/game-topup/jobs/:item */
export async function gameTopupJobAction(
    item: string,
    action: "retry" | "succeed" | "refund",
    note?: string,
    /** รายการของเซลล์: ทุนจริงที่จ่าย (บาท) */
    cost_baht?: number,
) {
    return run(async () => {
        await gameTopupApi.jobAction(item, { action, note, cost_baht });
        revalidatePath("/admin/game-delivery");
    });
}
/* ---------- เชื่อม wePAY ที่ตั้งในหลังบ้าน (บันทึกแล้วล็อก) → API /admin/game-topup/connection ---------- */
/** บันทึก ชื่อผู้ใช้/รหัสผ่าน/IP → ล็อกทันที (super_admin เท่านั้น) */
export async function saveWepayConnection(input: { username: string; password: string; server_ip: string }) {
    return run(async () => {
        const r = await gameTopupApi.saveConnection(input);
        revalidatePath("/admin/game-topup");
        revalidatePath("/admin/money");
        return r;
    });
}
/** ปลดล็อกเพื่อแก้ไข ต้องพิมพ์ "ปลดล็อก" (super_admin เท่านั้น · แจ้งเตือน super_admin ทุกคน) */
export async function unlockWepayConnection(confirm: string) {
    return run(async () => {
        const r = await gameTopupApi.unlockConnection(confirm);
        revalidatePath("/admin/game-topup");
        revalidatePath("/admin/money");
        return r;
    });
}
/** ทดสอบเชื่อมต่อ (เช็กยอดเงิน wePAY) */
export async function testWepayConnection() {
    return run(() => gameTopupApi.testConnection());
}
/* ---------- กล่องอีเมลรับรหัส (บันทึกแล้วล็อก) → API /admin/mail-codes/inbox ---------- */
export async function saveMailInbox(input: {
    host: string;
    port: number;
    secure: boolean;
    username: string;
    password: string;
    mailbox: string;
}) {
    return run(async () => {
        const r = await mailCodeApi.saveInbox(input);
        revalidatePath("/admin/mail-codes");
        return r;
    });
}
export async function unlockMailInbox(confirm: string) {
    return run(async () => {
        const r = await mailCodeApi.unlockInbox(confirm);
        revalidatePath("/admin/mail-codes");
        return r;
    });
}
export async function testMailInbox() {
    return run(() => mailCodeApi.testInbox());
}
export async function importStructuredStock(
    variantId: string,
    fields: Record<string, string>,
    expiresAt: string,
    batch: string,
) {
    return run(async () => {
        const result = await adminApi.importStock({
            variant_id: variantId,
            batch_label: batch.trim() || undefined,
            rows: [{ fields, account_expires_at: expiresAt || undefined }],
        });
        revalidatePath("/admin/inventory");
        revalidatePath("/admin");
        return result;
    });
}
export async function stockCounterForm(variantId: string, v: V) {
    return setStockCounter(variantId, v.value === "" ? null : Number(v.value));
}
export async function voidStockForm(variantId: string, v: V) {
    return voidStock(variantId, Number(v.count));
}
export async function broadcastForm(v: V) {
    return broadcast({
        audience: v.audience,
        customer_code: v.customer_code || undefined,
        title: v.title,
        body: v.body || undefined,
        link: v.link || undefined,
    });
}
export async function grantRoleForm(v: V) {
    return run(async () => {
        const role = z.enum(["admin", "secretary"]).parse(v.role);
        await adminApi.grantRole(v.code ?? "", role, v.action !== "revoke");
        return done("/admin/staff");
    });
}

/* ---------- ร้านฟอนต์ (API modules/fonts · หน้า components/features/admin/font-setup.tsx) ---------- */
export async function fontSave(productId: string, input: unknown) {
    return run(async () => {
        await fontApi.adminSave(productId, input);
        revalidatePath("/admin/fonts");
        revalidatePath(`/admin/fonts/${productId}`);
    });
}
/** สร้างฟอนต์ใหม่ → คืน { id, slug } สำหรับกรณีที่เลือกอัปไฟล์ต่อ */
export async function fontCreate(input: unknown) {
    return run(async () => {
        const res = await fontApi.adminCreate(input);
        revalidatePath("/admin/fonts");
        return res;
    });
}
/** บันทึกราคากลางทุกประเภท → API PUT /admin/fonts/central/prices (ฟอนต์ที่ใช้ราคากลางเปลี่ยนตามทันที) */
export async function fontCentralPricesSave(input: unknown) {
    return run(async () => {
        const res = await fontApi.saveCentralPrices(input);
        revalidatePath("/admin/fonts", "layout");
        revalidatePath("/", "layout");
        return res;
    });
}
/** แก้ข้อมูล + ราคาตามสิทธิ์ → API PUT /admin/fonts/:id */
export async function fontUpdate(productId: string, input: unknown) {
    return run(async () => {
        const res = await fontApi.adminUpdate(productId, input);
        revalidatePath("/admin/fonts");
        revalidatePath(`/admin/fonts/${productId}`);
        return res;
    });
}
/** ขอลิงก์อัปโหลดตรงไป Storage (ไฟล์ไม่ผ่านเซิร์ฟเวอร์เว็บ) */
type FontSlot = "preview" | "preview_thin" | "preview_bold" | "file"; // ← API fonts/font.admin.ts slotSchema
export async function fontUploadUrl(productId: string, slot: FontSlot, ext: string) {
    return run(async () => fontApi.adminUpload(productId, { slot, ext }));
}
/** หลังอัปโหลดเสร็จ: API ตรวจเนื้อไฟล์ แล้วผูกกับสินค้า (ไฟล์ขาย = ปิดออเดอร์ที่รอไฟล์ให้ด้วย) */
export async function fontAttach(productId: string, slot: FontSlot, path: string, fileName?: string | null) {
    return run(async () => {
        const res = await fontApi.adminAttach(productId, { slot, path, file_name: fileName });
        revalidatePath(`/admin/fonts/${productId}`);
        return res;
    });
}
/** ลบไฟล์ตัวอย่างน้ำหนักหนึ่ง (บาง/หนา) → API POST /admin/fonts/products/:id/remove-preview */
export async function fontRemovePreview(productId: string, slot: Exclude<FontSlot, "file">) {
    return run(async () => {
        await fontApi.adminRemovePreview(productId, slot);
        revalidatePath(`/admin/fonts/${productId}`);
    });
}
export async function fontRevoke(licenseId: string, reason: string) {
    return run(async () => done((await fontApi.adminRevoke(licenseId, reason), "/admin/fonts/licenses")));
}
