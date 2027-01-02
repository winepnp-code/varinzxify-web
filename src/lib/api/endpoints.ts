import "server-only";

import type {
    SalesPeriod,
    SecretaryAdmin,
    SecretaryCustomer,
    SecretaryFinancial,
    SecretaryMessage,
    SecretaryReply,
    SecretarySettings,
} from "@/lib/secretary";

// Types only: erased at build time, so no backend code is bundled into the storefront.
// `npm run check:boundaries` fails the build if anything here becomes a runtime import.
import type { MeView, Permission } from "@/lib/validators/access";
import type { UploadKind } from "@api/modules/admin/fields";
import type { adminService, crudService, opsService, ResourceField } from "@api/modules/admin";
import type { emailAdminService } from "@api/modules/admin/email-admin.service";
import type { retentionService } from "@api/modules/admin/retention.service";
import type { storageService } from "@api/modules/admin/storage.service";
import type { mediaService } from "@api/modules/admin/media";
import type { systemStatus } from "@api/modules/admin/system-monitor";
import type { worklistService } from "@api/modules/admin/worklist.service";
import type { gameDeliveryQueue, runGameDelivery } from "@api/modules/orders/game-delivery";
import type { cartService } from "@api/modules/cart";
import type { CategoryCreate, CategoryFlags, categoryService } from "@api/modules/categories";
import type { discordGiftAdmin } from "@api/modules/discord-gifts/discord-gift-admin";
import type { listDiscordGifts } from "@api/modules/discord-gifts/discord-gift-catalog";
import type { discordGifts } from "@api/modules/discord-gifts/discord-gifts";
import type { couponService } from "@api/modules/coupons";
import type { centralPrices, fontAdmin, fontService } from "@api/modules/fonts";
import type { inventoryService } from "@api/modules/inventory";
import type { InventoryImportInput } from "@api/modules/inventory/dtos/inventory.dto";
import type { gameTopupService, wepayConnection } from "@api/modules/game-topup";
import type { partnerAdmin } from "@api/modules/partner";
import type { getLineStickerImages } from "@api/modules/line-stickers/line-store.catalog";
import type { nethinatConnection } from "@api/modules/line-stickers/nethinat.connection";
import type { lineStickers } from "@api/modules/line-stickers/line-stickers.service";
import type { mailCodeService } from "@api/modules/mail-codes";
import type { taxService } from "@api/modules/invoices";
import type { verifyDocument } from "@api/modules/invoices/document-verify.service";
import type { receiptService } from "@api/modules/invoices/receipt.service";
import type { membershipService } from "@api/modules/memberships";
import type { notificationService } from "@api/modules/notifications";
import type { orderService } from "@api/modules/orders";
import type { feelFreePaySettings, paymentService } from "@api/modules/payments";
import type { advisorService } from "@api/modules/advisor/advisor.service";
import type { pairDeals } from "@api/modules/pair-deals/pair-deals.service";
import type { premiumItems, premiumOps, premiumService, providerService } from "@api/modules/premium";
import type { ProductListQuery, productService } from "@api/modules/products";
import type { productAgentPrices } from "@api/modules/products/agent-price";
import type { robuxService } from "@api/modules/robux/robux.service";
import type { scanPayService } from "@api/modules/scan-pay/scan-pay.service";
import type { ScanKind } from "@api/modules/scan-pay/scan-pay.kinds";
import type { reviewService } from "@api/modules/reviews";
import type { siteUpdateService } from "@api/modules/site-updates";
import type { HelpArticleInput, helpService } from "@api/modules/help";
import type { rewardService } from "@api/modules/rewards";
import type { settingsService } from "@api/modules/settings";
import type { subscriptionService } from "@api/modules/subscriptions";
import type { supportService } from "@api/modules/support";
import type { authEmailService, memberService, userService } from "@api/modules/users";
import type { walletService } from "@api/modules/wallet";
import type { walletGatewayService } from "@api/modules/wallet/wallet-gateway.service";
import type { CreditRules } from "@api/modules/wallet/credit-rules";

import type { RentalOverview, RentalResponse } from "@api/modules/rental/rental.controller";
import { api, apiFetch, type Query, seg } from "./client";

export const rentalApi = {
    overview: (manage: boolean) => api.get<RentalOverview>(manage ? "/rental/manage" : "/rental"),
    submit: (action: string, input: unknown) => api.post<RentalResponse>("/rental", { action, input }),
};

/**
 * Every API endpoint the storefront and back office use, in one place.
 * Response types follow the API's services, so a change there shows up here as a type error.
 */
type R<F extends (...args: any) => any> = Awaited<ReturnType<F>>;
type Item<F extends (...args: any) => any> = R<F> extends { items: (infer T)[] } ? T : never;

/* ---------- public storefront ---------- */
export const storefrontApi = {
    settings: () => api.get<R<typeof settingsService.getPublic>>("/storefront/settings"),
    sections: () => api.get<R<typeof settingsService.getSections>>("/storefront/sections"),
    content: () => api.get<R<typeof settingsService.getContent>>("/storefront/content"),
    activity: (limit = 20) => api.get<R<typeof settingsService.activity>>("/storefront/activity", { limit }),
    stats: () => api.get<R<typeof settingsService.stats>>("/storefront/stats"),
    home: () => api.get<R<typeof productService.homeShelves>>("/storefront/home"),
    categories: () => api.get<R<typeof categoryService.list>>("/categories"),
    products: (query: Partial<Record<keyof ProductListQuery, unknown>>) =>
        api.page<Item<typeof productService.list>>("/products", query as Query),
    product: (slug: string) => api.get<R<typeof productService.getBySlug>>(`/products/${seg(slug)}`),
    reviews: (limit = 12, productId?: string) =>
        api.get<R<typeof reviewService.listPublished>>("/reviews", { limit, product_id: productId }),
    updates: (limit = 30) => api.get<R<typeof siteUpdateService.list>>("/storefront/updates", { limit }),
    markUpdateRead: (id: string) =>
        api.post<R<typeof siteUpdateService.markRead>>(`/storefront/updates/${seg(id)}/read`, {}),
    markAllUpdatesRead: () => api.post<R<typeof siteUpdateService.markAllRead>>("/storefront/updates/read-all", {}),
};

/* ---------- cart / checkout / payments ---------- */
export const shopApi = {
    cart: () => api.get<R<typeof cartService.get>>("/cart"),
    // upgrade_license_id = อัปเกรดสิทธิ์ฟอนต์ (ราคาส่วนต่างคิดฝั่ง API)
    addToCart: (input: {
        variant_id: string;
        quantity: number;
        player_uid?: string;
        player_server?: string;
        upgrade_license_id?: string;
    }) =>
        api.post<R<typeof cartService.add>>("/cart", input),
    updateCart: (input: { item_id: string; quantity: number }) =>
        api.patch<R<typeof cartService.update>>("/cart", input),
    /** Pass the new access token when calling right after sign-in, before the session cookie is readable */
    mergeCart: (accessToken?: string) => apiFetch("POST", "/cart/merge", { body: {}, accessToken }),
    previewCoupon: (input: { code: string }) =>
        api.post<R<typeof couponService.preview>>("/coupons/preview", input),
    checkout: (input: unknown) => api.post<R<typeof orderService.checkout>>("/orders", input),
    paymentStatus: (orderId: string) =>
        api.get<R<typeof orderService.paymentStatus>>(`/orders/${seg(orderId)}/payment-status`),
    lookupOrder: (input: { order_no: string; email: string }) =>
        api.post<R<typeof orderService.lookup>>("/orders/lookup", input),
    slipUpload: (input: { payment_id: string; content_type: string }) =>
        api.post<R<typeof paymentService.createSlipUpload>>("/payments/slips/upload", input),
    submitSlip: (input: unknown) => api.post<R<typeof paymentService.submitSlip>>("/payments/slips", input),
    redeemReward: (input: { reward_id: string; request_key: string }) =>
        api.post<R<typeof rewardService.redeem>>("/rewards/redeem", input),
    buyMembership: (input: { plan_code: string; payment_method: string }) =>
        api.post<R<typeof membershipService.purchase>>("/memberships", input),
    createTicket: (input: unknown) => api.post<R<typeof supportService.create>>("/support/tickets", input),
    submitReview: (input: unknown) => api.post<R<typeof reviewService.submit>>("/reviews", input),
};

/* ---------- signed-in customer ---------- */
export const accountApi = {
    acceptOwnerInvite: () => api.post<{ accepted: boolean }>("/me/accept-owner-invite"),
    me: () => api.get<MeView>("/me"),
    profile: () => api.get<R<typeof userService.me>>("/me/profile"),
    updateProfile: (input: unknown) => api.patch<R<typeof userService.updateMe>>("/me/profile", input),
    // ข้อมูลส่วนตัว v2 → varinzxify-api/src/modules/users/user.service.ts
    setUsername: (username: string) => api.post<R<typeof userService.setUsername>>("/me/username", { username }),
    usernameAvailable: (username: string) =>
        api.get<R<typeof userService.usernameAvailable>>("/users/username-available", { username }),
    /** เข้าสู่ระบบด้วยอีเมลหรือชื่อผู้ใช้ → token (ใช้ใน server action loginWithPassword เท่านั้น ไม่ส่งถึงเบราว์เซอร์) · API มีด่านรหัสผิด (users/login-guard.ts) */
    login: (identifier: string, password: string, captchaToken?: string) =>
        api.post<R<typeof userService.login>>("/auth/login", { identifier, password, captchaToken }),
    /** สมัคร / ส่งอีเมลยืนยันซ้ำ / ลืมรหัสผ่าน → API สร้างลิงก์และส่งอีเมลเอง (users/auth-email.ts)
     *  captchaToken = Cloudflare Turnstile (API ตรวจเมื่อตั้ง TURNSTILE_SECRET_KEY) */
    signup: (input: { email: string; password: string; username: string; referral_code?: string; captchaToken?: string }) =>
        api.post<R<typeof authEmailService.signup>>("/auth/signup", input),
    resendConfirmation: (email: string) =>
        api.post<R<typeof authEmailService.resend>>("/auth/resend", { email }),
    passwordReset: (email: string, captchaToken?: string) =>
        api.post<R<typeof authEmailService.passwordReset>>("/auth/password-reset", { email, captchaToken }),
    avatarUpload: (contentType: string) =>
        api.post<R<typeof userService.createAvatarUpload>>("/me/avatar/upload", { content_type: contentType }),
    changePassword: (input: { current_password: string; new_password: string }) =>
        api.post<R<typeof userService.changePassword>>("/me/password", input),
    /** ลบบัญชีของตัวเอง → POST /me/delete (user.service.ts deleteMe) */
    deleteAccount: (input: { confirm: string; password?: string }) =>
        api.post<R<typeof userService.deleteMe>>("/me/delete", input),
    profileHistory: () => api.get<R<typeof userService.myHistory>>("/me/profile/history"),
    orders: (query: Query) => api.page<Item<typeof orderService.listMine>>("/orders", query),
    order: (id: string) => api.get<R<typeof orderService.getForActor>>(`/orders/${seg(id)}`),
    receipts: () => api.get<R<typeof receiptService.mine>>("/receipts"),
    receipt: (source: string, id: string) =>
        api.get<R<typeof receiptService.detail>>(`/receipts/${seg(source)}/${seg(id)}`),
    receiptPdf: (source: "order" | "topup" | "gateway", id: string) =>
        api.get<R<typeof receiptService.pdf>>(`/receipts/${source}/${seg(id)}/pdf`),
    emailReceipt: (source: "order" | "topup" | "gateway", id: string) =>
        api.post<R<typeof receiptService.email>>(`/receipts/${source}/${seg(id)}/email`, {}),
    reveal: (orderItemId: string) =>
        api.get<R<typeof inventoryService.reveal>>(`/order-items/${seg(orderItemId)}/delivery`),
    coupons: () => api.get<R<typeof couponService.mine>>("/me/coupons"),
    subscriptions: () => api.get<R<typeof subscriptionService.listMine>>("/me/subscriptions"),
    favorites: () => api.get<R<typeof userService.favorites>>("/me/favorites"),
    reviews: () => api.get<R<typeof reviewService.listMine>>("/me/reviews"),
    notifications: () => api.get<R<typeof notificationService.listMine>>("/me/notifications"),
    markNotificationsRead: () => api.post<null>("/me/notifications/read-all"),
    starCard: () => api.get<R<typeof rewardService.card>>("/rewards/card"),
    starHistory: (limit = 30) => api.get<R<typeof rewardService.history>>("/rewards/history", { limit }),
    redemptions: () => api.get<R<typeof rewardService.redemptions>>("/rewards/redemptions"),
    membership: () => api.get<R<typeof membershipService.current>>("/memberships/current"),
    tickets: () => api.get<R<typeof supportService.listMine>>("/support/tickets"),
    wallet: () => api.get<R<typeof walletService.mine>>("/wallet"),
    topupMethods: () =>
        api.get<R<typeof walletGatewayService.methods> & { gift: boolean; rules: CreditRules }>(
            "/wallet/topups/methods",
        ),
    topupQuote: (input: { method: "bank" | "promptpay"; amount_satang: number }) =>
        api.post<R<typeof walletService.quote>>("/wallet/topups/quote", input),
    startOnlineTopup: (input: {
        method: "promptpay" | "truemoney";
        amount_satang: number;
        request_id?: string;
        expected_fee_satang?: number;
    }) => api.post<R<typeof walletGatewayService.start>>("/wallet/topups/online", input),
    onlineTopupStatus: (id: string) =>
        api.post<R<typeof walletGatewayService.status>>(`/wallet/topups/online/${seg(id)}/status`),
    topupUpload: (contentType: string) =>
        api.post<R<typeof walletService.createTopupUpload>>("/wallet/topups/upload", { content_type: contentType }),
    submitTopup: (input: {
        amount_satang: number;
        storage_path: string;
        request_id?: string;
        expected_fee_satang?: number;
    }) => api.post<R<typeof walletService.submitTopup>>("/wallet/topups", input),
    previewGiftTopup: (gift_url: string) =>
        api.post<R<typeof walletService.giftTopup>>("/wallet/topups/gift/preview", { gift_url }),
    submitGiftTopup: (gift_url: string, expected_fee_satang: number) =>
        api.post<R<typeof walletService.giftTopup>>("/wallet/topups/gift", { gift_url, expected_fee_satang }),
};

/* ---------- ใบกำกับภาษีจากการเติมเงิน (API: varinzxify-api/src/modules/invoices/tax.service.ts · README.md) ---------- */
/** ตรวจสอบเอกสารจาก QR (ไม่ต้องเข้าระบบ) ← app/(main)/verify/[id]/page.tsx */
export const verifyApi = (id: string) => api.get<R<typeof verifyDocument>>(`/documents/${seg(id)}`);

export const taxApi = {
    eligible: () => api.get<R<typeof taxService.eligible>>("/tax/eligible"),
    requests: () => api.get<R<typeof taxService.mine>>("/tax/requests"),
    create: (input: unknown) => api.post<R<typeof taxService.create>>("/tax/requests", input),
    update: (id: string, input: unknown) => api.patch<R<typeof taxService.update>>(`/tax/requests/${seg(id)}`, input),
    cancel: (id: string) => api.post<R<typeof taxService.cancel>>(`/tax/requests/${seg(id)}/cancel`, {}),
    profiles: () => api.get<R<typeof taxService.profiles>>("/tax/profiles"),
    /** มี id = แก้ชุดเดิม · ไม่มี = เพิ่มชุดใหม่ */
    saveProfile: (input: unknown, id?: string) =>
        id
            ? api.patch<R<typeof taxService.updateProfile>>(`/tax/profiles/${seg(id)}`, input)
            : api.post<R<typeof taxService.saveProfile>>("/tax/profiles", input),
    deleteProfile: (id: string) => api.delete(`/tax/profiles/${seg(id)}`),
    invoice: (id: string) => api.get<R<typeof taxService.invoice>>(`/tax/invoices/${seg(id)}`),
    /** ลิงก์ดาวน์โหลด PDF ต้นฉบับ อายุ 5 นาที ← app/(main)/account/tax-invoices/[id]/pdf/route.ts */
    invoicePdf: (id: string) => api.get<R<typeof taxService.pdf>>(`/tax/invoices/${seg(id)}/pdf`),
    sendInvoiceEmail: (id: string) => api.post<R<typeof taxService.sendEmail>>(`/tax/invoices/${seg(id)}/email`, {}),
    /* หลังบ้าน (payments.manage) */
    queue: (status: string, q?: string, type?: string) => api.get<R<typeof taxService.queue>>("/admin/tax/requests", { status, q, type }),
    /** ยอดสรุปรายเดือน แยกบริษัท/บุคคล/ใบอย่างย่อ */
    summary: (month?: string) => api.get<R<typeof taxService.summary>>("/admin/tax/summary", { month }),
    /** ค้นใบเสร็จตามเลขที่ + ออกใบเต็มรูปให้ลูกค้าที่ติดต่อร้าน (components/features/admin/tax-issue.tsx) */
    receiptForStaff: (no: string) => api.get<R<typeof taxService.receiptForStaff>>("/admin/tax/receipt", { no }),
    issueForCustomer: (input: unknown) => api.post<R<typeof taxService.issueForCustomer>>("/admin/tax/issue", input),
    /** เปิดให้ขอใบกำกับย้อนหลังเฉพาะใบเสร็จนี้ */
    allowLate: (receiptNo: string) =>
        api.post<R<typeof taxService.allowLate>>("/admin/tax/late-requests", { receipt_no: receiptNo }),
    /** ใบเต็มรูปที่ออกแล้วทุกใบ (หน้า /admin/tax-invoices) */
    issued: (query: Query) =>
        api.page<Item<typeof taxService.issued>>("/admin/tax/invoices", query),
    review: (id: string, input: { decision: "approve" | "changes" | "reject"; item?: string; note?: string }) =>
        api.post<R<typeof taxService.review>>(`/admin/tax/requests/${seg(id)}/review`, input),
    resend: (id: string) => api.post<R<typeof taxService.resend>>(`/admin/tax/requests/${seg(id)}/resend`, {}),
    /** ยกเลิกใบกำกับที่ออกแล้ว (ต้องมีเหตุผล) → API taxService.void */
    void: (id: string, reason: string) =>
        api.post<R<typeof taxService.void>>(`/admin/tax/requests/${seg(id)}/void`, { reason }),
};

/**
 * ช่องทางเติมเกม (wePAY) → API varinzxify-api/src/modules/game-topup (README.md)
 * หน้าร้าน /games, /games/[slug], /games/orders/[id] · หลังบ้าน /admin/game-topup, /admin/game-delivery
 */
/** ประเภทของ wePAY: gtopup = เติมเกม · mtopup = เติมเงินมือถือ · cashcard = บัตรเงินสด/บัตรเกม · billpay = จ่ายบิล */
export type WepayTab = "gtopup" | "mtopup" | "cashcard" | "billpay";

export const gameTopupApi = {
    /** type: game (ค่าเริ่มต้น) / mobile = เติมเงินมือถือ / card = บัตรเงินสด/บัตรเกม / bill = จ่ายบิล */
    games: (type: "game" | "mobile" | "card" | "bill" = "game") =>
        api.get<R<typeof gameTopupService.games>>(`/game-topup/games?type=${type}`),
    game: (slug: string) => api.get<R<typeof gameTopupService.game>>(`/game-topup/games/${seg(slug)}`),
    order: (input: unknown) => api.post<R<typeof gameTopupService.order>>("/game-topup/orders", input),
    status: (id: string) => api.get<R<typeof gameTopupService.status>>(`/game-topup/orders/${seg(id)}`),
    /* หลังบ้าน */
    provider: () => api.get<R<typeof gameTopupService.provider>>("/admin/game-topup/provider"),
    catalog: (type: WepayTab = "gtopup") =>
        api.get<R<typeof gameTopupService.catalog>>(`/admin/game-topup/catalog?type=${type}`),
    /* กฎกำไร / ส่วนลด wePAY / ซิงก์ราคา → game-topup/topup-pricing.ts, wepay-sync.ts */
    pricing: () => api.get<R<typeof gameTopupService.pricing>>("/admin/game-topup/pricing"),
    savePricing: (input: unknown) =>
        api.put<R<typeof gameTopupService.savePricing>>("/admin/game-topup/pricing", input),
    /* ช่องทางเติมรายเกม wePAY ↔ เซลล์ Garena → topup-route-card.tsx */
    routes: () => api.get<R<typeof gameTopupService.routes>>("/admin/game-topup/routes"),
    saveRoute: (input: { company_ids: string[]; route: "wepay" | "seller" }) =>
        api.put<R<typeof gameTopupService.saveRoute>>("/admin/game-topup/route", input),
    saveRate: (input: { type: WepayTab; company_id: string; discount_percent: number | null }) =>
        api.put<R<typeof gameTopupService.saveRate>>("/admin/game-topup/rates", input),
    sync: () => api.post<R<typeof gameTopupService.sync>>("/admin/game-topup/sync", {}),
    syncLog: () => api.get<R<typeof gameTopupService.syncLog>>("/admin/game-topup/sync-log"),
    /* กำไร/ทุน/คืนเงินรายวัน (reports.financial) → game-topup/game-topup.report.ts */
    report: (days: number) => api.get<R<typeof gameTopupService.report>>(`/admin/game-topup/report?days=${days}`),
    importBatch: (input: unknown) => api.post<R<typeof gameTopupService.importBatch>>("/admin/game-topup/import-batch", input),
    importGame: (input: unknown) => api.post<R<typeof gameTopupService.importGame>>("/admin/game-topup/import", input),
    jobAction: (item: string, input: { action: "retry" | "succeed" | "refund"; note?: string; cost_baht?: number }) =>
        api.post<R<typeof gameTopupService.jobAction>>(`/admin/game-topup/jobs/${seg(item)}`, input),
    /* ตั้งค่าเชื่อม wePAY ในหลังบ้าน (บันทึกแล้วล็อก) → varinzxify-api/src/modules/game-topup/game-topup.connection.ts */
    connection: () => api.get<R<typeof wepayConnection.status>>("/admin/game-topup/connection"),
    saveConnection: (input: { username: string; password: string; server_ip: string }) =>
        api.put<R<typeof wepayConnection.save>>("/admin/game-topup/connection", input),
    unlockConnection: (confirm: string) =>
        api.post<R<typeof wepayConnection.unlock>>("/admin/game-topup/connection/unlock", { confirm }),
    testConnection: () => api.post<R<typeof wepayConnection.test>>("/admin/game-topup/connection/test", {}),
};

/**
 * รับรหัสยืนยันจากอีเมล → API varinzxify-api/src/modules/mail-codes (README.md)
 * หน้าร้าน /code (code.<โดเมน>) · หลังบ้าน /admin/mail-codes
 */
export const mailCodeApi = {
    config: () => api.get<R<typeof mailCodeService.config>>("/mail-codes"),
    lookup: (input: { service: string; email: string }) =>
        api.post<R<typeof mailCodeService.lookup>>("/mail-codes/lookup", input),
    /* หลังบ้าน */
    inbox: () => api.get<R<typeof mailCodeService.inboxStatus>>("/admin/mail-codes/inbox"),
    saveInbox: (input: unknown) => api.put<R<typeof mailCodeService.saveInbox>>("/admin/mail-codes/inbox", input),
    unlockInbox: (confirm: string) =>
        api.post<R<typeof mailCodeService.unlockInbox>>("/admin/mail-codes/inbox/unlock", { confirm }),
    testInbox: () => api.post<R<typeof mailCodeService.testInbox>>("/admin/mail-codes/inbox/test", {}),
    lookups: () => api.get<R<typeof mailCodeService.lookups>>("/admin/mail-codes/lookups"),
};

/**
 * แอปพรีเมียม: แม่แบบฟอร์ม · เพิ่มสต๊อกหลายฟอร์ม · ซื้อทันที · ข้อมูลรับสินค้า
 * → API varinzxify-api/src/modules/premium (README.md)
 */
/** ซื้อคู่ถูกกว่า (varinzxify-api/src/modules/pair-deals) · หน้าร้าน: components/features/pair-deals · หลังบ้าน: app/admin/pair-deals */
export const pairDealApi = {
    /** คู่ที่ซื้อได้ในราคาของคนที่ล็อกอิน · ใส่ product = เฉพาะคู่ที่มีสินค้านี้ */
    list: (product?: string) => api.get<R<typeof pairDeals.list>>("/pair-deals", { product }),
    buy: (input: PairBuyInput & { idempotency_key: string }) => api.post<R<typeof pairDeals.buy>>("/pair-deals/buy", input),
    admin: () => api.get<R<typeof pairDeals.admin>>("/admin/pair-deals"),
    create: (input: unknown) => api.post<R<typeof pairDeals.save>>("/admin/pair-deals", input),
    update: (id: string, input: unknown) => api.put<R<typeof pairDeals.save>>(`/admin/pair-deals/${seg(id)}`, input),
    remove: (id: string) => api.delete<R<typeof pairDeals.remove>>(`/admin/pair-deals/${seg(id)}`),
};
export type PairBuyInput = {
    deal_id: string;
    quantity: number;
    /** ราคารวมที่ลูกค้าเห็น: ราคาจริงแพงกว่า = API ไม่ซื้อให้ */
    expected_satang: number;
    /** ข้อมูลที่ลูกค้ากรอกแยกตามแอป { variant_id: { ช่อง: ค่า } } */
    inputs: Record<string, Record<string, string>>;
};

export const premiumApi = {
    /* หน้าร้าน */
    product: (productId: string) =>
        api.get<R<typeof premiumService.productInfo>>(`/premium/products/${seg(productId)}`),
    buy: (input: { variant_id: string; quantity: number; inputs: Record<string, string>; idempotency_key: string }) =>
        api.post<R<typeof premiumService.buy>>("/premium/buy", input),
    delivery: (orderId: string) =>
        api.get<R<typeof premiumService.delivery>>(`/premium/orders/${seg(orderId)}/delivery`),
    claim: (unitId: string, reason: string) =>
        api.post<R<typeof premiumService.claim>>(`/premium/units/${seg(unitId)}/claim`, { reason }),
    /* หลังบ้าน */
    kinds: () => api.get<{ kind: string; label: string; secret: boolean; buyer: boolean }[]>("/admin/premium/kinds"),
    templates: () => api.get<R<typeof premiumService.templates>>("/admin/premium/templates"),
    createTemplate: (input: unknown) =>
        api.post<R<typeof premiumService.saveTemplate>>("/admin/premium/templates", input),
    updateTemplate: (id: string, input: unknown) =>
        api.put<R<typeof premiumService.saveTemplate>>(`/admin/premium/templates/${seg(id)}`, input),
    deleteTemplate: (id: string) => api.delete(`/admin/premium/templates/${seg(id)}`),
    variants: () => api.get<R<typeof premiumService.variants>>("/admin/premium/variants"),
    variantSetup: (variantId: string) =>
        api.get<R<typeof premiumService.variantSetup>>(`/admin/premium/variants/${seg(variantId)}/setup`),
    ruleUsage: (ruleId: string) => api.get<R<typeof premiumService.ruleUsage>>(`/admin/premium/rules/${seg(ruleId)}/usage`),
    saveVariantSetup: (variantId: string, input: unknown) =>
        api.put<R<typeof premiumService.saveVariantSetup>>(`/admin/premium/variants/${seg(variantId)}/setup`, input),
    saveStock: (input: unknown) => api.post<R<typeof premiumService.saveStock>>("/admin/premium/stock", input),
    receipts: (variantId: string) =>
        api.get<R<typeof premiumService.receipts>>("/admin/premium/receipts", { variant: variantId }),
    units: (query: Query) => api.get<R<typeof premiumService.units>>("/admin/premium/units", query),
    /** ตารางสต๊อกทีละชิ้น · ดึงออก · ลบที่ยังไม่ขายทั้งหมด (stock-table.tsx) */
    items: (query: Query) => api.get<R<typeof premiumItems.list>>("/admin/premium/stock-items", query),
    withdraw: (variantId: string, count: number) =>
        api.post<R<typeof premiumItems.withdraw>>(`/admin/premium/variants/${seg(variantId)}/withdraw`, { count }),
    clearStock: (variantId: string) =>
        api.post<R<typeof premiumItems.clear>>(`/admin/premium/variants/${seg(variantId)}/clear`, {}),
    set: (id: string) => api.get<R<typeof premiumService.set>>(`/admin/premium/sets/${seg(id)}`),
    updateSet: (id: string, input: unknown) =>
        api.put<R<typeof premiumService.updateSet>>(`/admin/premium/sets/${seg(id)}`, input),
    pauseSet: (id: string, paused: boolean) =>
        api.post<R<typeof premiumService.pauseSet>>(`/admin/premium/sets/${seg(id)}/pause`, { paused }),
    notifySet: (id: string, input: { title: string; message: string }) =>
        api.post<R<typeof premiumService.notifySet>>(`/admin/premium/sets/${seg(id)}/notify`, input),
    copyProduct: (productId: string) =>
        api.post<R<typeof premiumService.copyProduct>>(`/admin/premium/products/${seg(productId)}/copy`, {}),
    /* ระยะ 2: งานค้าง · เคลมรายจอ · อัปเดตหลายรายการ · ส่งแจ้งเตือนใหม่ */
    worklist: () => api.get<R<typeof premiumService.worklist>>("/admin/premium/worklist"),
    replaceClaim: (id: string, input: { unit_id?: string | null; note?: string }) =>
        api.post<R<typeof premiumService.replaceClaim>>(`/admin/premium/claims/${seg(id)}/replace`, input),
    rejectClaim: (id: string, note: string) =>
        api.post<R<typeof premiumService.rejectClaim>>(`/admin/premium/claims/${seg(id)}/reject`, { note }),
    bulkUnits: (input: { ids: string[]; action: string; note?: string }) =>
        api.post<R<typeof premiumService.bulkUnits>>("/admin/premium/units/bulk", input),
    retryOutbox: (id: string) =>
        api.post<R<typeof premiumService.retryOutbox>>(`/admin/premium/outbox/${seg(id)}/retry`, {}),
    /* ระยะ 3: ราคาตัวแทน · จ่ายตรง QR/บัตร · ต่ออายุ · รายการรอส่ง · รายงาน · ผู้ให้บริการ · Telegram */
    /** ราคาตัวแทนต่ำสุดต่อสินค้า (การ์ดสินค้า · คนที่ไม่ใช่ตัวแทนได้ {}) ← lib/agent-prices.ts */
    /** ราคาตัวแทนต่อแพ็กเกจของสินค้า { variant_id: สตางค์ } ← lib/agent-prices.ts withAgentPrices */
    agentPrices: (productId: string) =>
        api.get<R<typeof productAgentPrices>>(`/products/${seg(productId)}/agent-prices`),
    resellerPrices: (productIds: string[]) =>
        api.get<R<typeof premiumService.resellerFromPrices>>(`/premium/reseller-prices?ids=${encodeURIComponent(productIds.join(","))}`),
    myPrices: (productId: string) =>
        api.get<R<typeof premiumService.myPrices>>(`/premium/products/${seg(productId)}/me`),
    buyDirect: (input: {
        variant_id: string;
        quantity: number;
        inputs: Record<string, string>;
        idempotency_key: string;
        method: "promptpay" | "card";
        card_token?: string;
    }) => api.post<R<typeof premiumService.buyDirect>>("/premium/buy-direct", input),
    renew: (unitId: string, idempotencyKey: string) =>
        api.post<R<typeof premiumService.renew>>(`/premium/units/${seg(unitId)}/renew`, {
            idempotency_key: idempotencyKey,
        }),
    fulfilItem: (itemId: string) =>
        api.post<R<typeof premiumService.fulfilItem>>(`/admin/premium/items/${seg(itemId)}/fulfil`, {}),
    refundItem: (itemId: string, note?: string) =>
        api.post<R<typeof premiumService.refundItem>>(`/admin/premium/items/${seg(itemId)}/refund`, { note }),
    report: (query: { from?: string; to?: string }) =>
        api.get<R<typeof premiumOps.report>>("/admin/premium/report", query),
    providers: () => api.get<R<typeof providerService.list>>("/admin/premium/providers"),
    createProvider: (input: unknown) => api.post<R<typeof providerService.save>>("/admin/premium/providers", input),
    updateProvider: (id: string, input: unknown) =>
        api.put<R<typeof providerService.save>>(`/admin/premium/providers/${seg(id)}`, input),
    deleteProvider: (id: string) => api.delete(`/admin/premium/providers/${seg(id)}`),
    telegramTest: () => api.post<{ ok: boolean }>("/admin/telegram/test", {}),
    // บอตแจ้งเตือนของร้าน (ร้านเช่าตั้งเองได้) → varinzxify-api/src/shared/notify/telegram.ts
    telegramToken: () => api.get<TelegramStatus>("/admin/telegram/token"),
    saveTelegramToken: (token: string) => api.put<TelegramStatus>("/admin/telegram/token", { token }),
    removeTelegramToken: async () => {
        await api.delete("/admin/telegram/token");
        return api.get<TelegramStatus>("/admin/telegram/token");
    },
    telegramChats: () => api.get<{ id: string; title: string; type: string }[]>("/admin/telegram/chats"),
    useTelegramChat: (chatId: string) =>
        api.post<{ chat_id: string; enabled: boolean }>("/admin/telegram/chat", { chat_id: chatId }),
    // แจ้งเตือนร้านเข้า Discord → varinzxify-api/src/shared/notify/discord.ts
    discordAlert: () => api.get<DiscordAlertStatus>("/admin/discord-alert"),
    saveDiscordAlert: (input: { webhook_url?: string; enabled?: boolean }) =>
        api.put<DiscordAlertStatus>("/admin/discord-alert", input),
    removeDiscordAlert: async () => {
        await api.delete("/admin/discord-alert");
        return api.get<DiscordAlertStatus>("/admin/discord-alert");
    },
    testDiscordAlert: () => api.post<{ ok: boolean }>("/admin/discord-alert/test", {}),
};

/** สถานะแจ้งเตือน Discord ของร้าน (ไม่มีลิงก์จริง) */
export type DiscordAlertStatus = { configured: boolean; enabled: boolean; name: string | null; canStore: boolean };

/** สถานะบอต Telegram ของร้าน (ไม่มีโทเคนจริง) */
export type TelegramStatus = { source: "admin" | "environment" | "none"; canStore: boolean; bot: string | null };

/* ---------- back office ---------- */
export interface ResourceMeta {
    key: string;
    label: string;
    permission: Permission;
    fields: ResourceField[];
    /** Rows are deactivated instead of deleted */
    softDelete: boolean;
}

/* ---------- ร้านฟอนต์ + ใบอนุญาต (varinzxify-api/src/modules/fonts) ---------- */
export const fontApi = {
    home: () => api.get<R<typeof fontService.home>>("/fonts/home"),
    detail: (slug: string) => api.get<R<typeof fontService.detail>>(`/fonts/items/${seg(slug)}`),
    verifyToken: (token: string) => api.get<R<typeof fontService.verify>>(`/fonts/verify/${seg(token)}`),
    verifyNo: (no: string) => api.get<R<typeof fontService.verify>>("/fonts/verify", { no }),
    licenses: () => api.get<R<typeof fontService.mine>>("/fonts/licenses"),
    // ตัวเลือกอัปเกรดสิทธิ์ + ราคาส่วนต่าง (คลังฟอนต์ปุ่ม "อัปเกรดสิทธิ์")
    upgrades: (id: string) => api.get<R<typeof fontService.upgradeOptions>>(`/fonts/licenses/${seg(id)}/upgrades`),
    setHolder: (id: string, holder_name: string) =>
        api.patch<R<typeof fontService.setHolder>>(`/fonts/licenses/${seg(id)}/holder`, { holder_name }),
    download: (id: string) => api.get<R<typeof fontService.download>>(`/fonts/licenses/${seg(id)}/download`),
    certificate: (id: string) => api.get<R<typeof fontService.certificate>>(`/fonts/licenses/${seg(id)}/certificate`),
    // ปุ่มเดียวได้ 2 ไฟล์: ฟอนต์ + ใบอนุญาต PDF
    files: (id: string) => api.get<R<typeof fontService.files>>(`/fonts/licenses/${seg(id)}/files`),
    // หน้าจัดการฟอนต์ /admin/fonts (สต๊อก + สร้าง/แก้ข้อมูลและราคา)
    adminList: (query: Record<string, string | undefined>) => api.get<R<typeof fontAdmin.list>>("/admin/fonts", query as Query),
    /* ราคากลางต่อประเภทใบอนุญาต (หน้า /admin/fonts/prices) ← API fonts/font.prices.ts */
    centralPrices: () => api.get<R<typeof centralPrices.list>>("/admin/fonts/central/prices"),
    saveCentralPrices: (body: unknown) => api.put<R<typeof centralPrices.save>>("/admin/fonts/central/prices", body),
    adminCreate: (body: unknown) => api.post<R<typeof fontAdmin.create>>("/admin/fonts", body),
    adminUpdate: (productId: string, body: unknown) => api.put<R<typeof fontAdmin.update>>(`/admin/fonts/${seg(productId)}`, body),
    /* หลังบ้าน */
    adminGet: (productId: string) => api.get<R<typeof fontAdmin.get>>(`/admin/fonts/products/${seg(productId)}`),
    adminSave: (productId: string, body: unknown) =>
        api.put<R<typeof fontAdmin.save>>(`/admin/fonts/products/${seg(productId)}`, body),
    adminUpload: (productId: string, body: { slot: "preview" | "preview_thin" | "preview_bold" | "file"; ext: string }) =>
        api.post<R<typeof fontAdmin.uploadUrl>>(`/admin/fonts/products/${seg(productId)}/upload`, body),
    adminAttach: (
        productId: string,
        body: { slot: "preview" | "preview_thin" | "preview_bold" | "file"; path: string; file_name?: string | null },
    ) =>
        api.post<R<typeof fontAdmin.attach>>(`/admin/fonts/products/${seg(productId)}/attach`, body),
    // ลบไฟล์ตัวอย่างน้ำหนักบาง/หนา (หน้าร้านซ่อนปุ่มนั้น)
    adminRemovePreview: (productId: string, slot: "preview" | "preview_thin" | "preview_bold") =>
        api.post<R<typeof fontAdmin.removePreview>>(`/admin/fonts/products/${seg(productId)}/remove-preview`, { slot }),
    adminLicenses: (query: { q?: string; page?: number }) =>
        api.page<Item<typeof fontAdmin.licenses>>("/admin/fonts/licenses", query as Query),
    adminRevoke: (id: string, reason: string) =>
        api.post<R<typeof fontAdmin.revoke>>(`/admin/fonts/licenses/${seg(id)}/revoke`, { reason }),
};

/** ร้านของตกแต่ง Discord → varinzxify-api/src/modules/discord-gifts (README.md) */
/** คีย์ API ของเว็บเช่า (หลังบ้าน /admin/partners) */
export const partnerApi = {
    list: () => api.get<R<typeof partnerAdmin.list>>("/admin/partners"),
    create: (input: { name: string; email: string }) =>
        api.post<R<typeof partnerAdmin.create>>("/admin/partners", input),
    addKey: (id: string) => api.post<R<typeof partnerAdmin.addKey>>(`/admin/partners/${seg(id)}/keys`),
    setActive: (id: string, active: boolean) =>
        api.post<R<typeof partnerAdmin.setActive>>(`/admin/partners/${seg(id)}/active`, { active }),
    revokeKey: (id: string) => api.post<R<typeof partnerAdmin.revokeKey>>(`/admin/partner-keys/${seg(id)}/revoke`),
};

export const discordGiftApi = {
    catalog: (query: { kind?: string; category?: string; q?: string; sort?: string; page?: string; skus?: string }) =>
        api.get<R<typeof listDiscordGifts>>("/discord-gifts", query),
    buy: (input: { sku: string; expected_satang: number; request_id: string }) =>
        api.post<R<typeof discordGifts.buy>>("/discord-gifts/orders", input),
    order: (id: string) => api.get<R<typeof discordGifts.order>>(`/discord-gifts/orders/${seg(id)}`),
    admin: (query: { q?: string; kind?: string; page?: string }) =>
        api.get<R<typeof discordGiftAdmin.overview>>("/admin/discord-gifts", query),
    sync: () => api.post<{ updated: number }>("/admin/discord-gifts/sync"),
    saveConnection: (input: { api_key?: string; webhook_secret?: string; enabled?: boolean }) =>
        api.put<R<typeof discordGiftAdmin.saveConnection>>("/admin/discord-gifts/connection", input),
    saveTiers: (input: unknown) => api.put<{ ok: boolean }>("/admin/discord-gifts/tiers", input),
    saveProduct: (input: { sku: string; mode: string; sale_satang?: number }) =>
        api.put<{ ok: boolean }>("/admin/discord-gifts/products", input),
    recheck: (id: string) => api.post<{ updated: boolean }>(`/admin/discord-gifts/orders/${seg(id)}/recheck`),
    refund: (id: string) => api.post<{ refunded: boolean }>(`/admin/discord-gifts/orders/${seg(id)}/refund`),
};

/** ขาย Robux ส่งอัตโนมัติผ่าน FluxGate → varinzxify-api/src/modules/robux (README.md) */
export const robuxApi = {
    shop: () => api.get<R<typeof robuxService.shop>>("/robux"),
    check: (input: { variant_id: string; username: string }) =>
        api.post<R<typeof robuxService.check>>("/robux/check", input),
    order: (input: { variant_id: string; username: string; idempotency_key: string }) =>
        api.post<R<typeof robuxService.order>>("/robux/orders", input),
    admin: () => api.get<R<typeof robuxService.overview>>("/admin/robux"),
    saveConnection: (input: { api_key?: string; webhook_secret?: string; enabled?: boolean }) =>
        api.put<{ ok: boolean }>("/admin/robux/connection", input),
    savePackages: (input: {
        category_id?: string;
        packages: { robux: number; price_satang: number; cost_satang: number; active: boolean }[];
    }) => api.put<R<typeof robuxService.savePackages>>("/admin/robux/packages", input),
};

/** สแกนจ่ายพร้อมเพย์แล้วซื้อทันที → varinzxify-api/src/modules/scan-pay (README.md) */
export const scanPayApi = {
    options: () => api.get<R<typeof scanPayService.options>>("/scan-pay"),
    /** input = ข้อมูลเดียวกับที่ส่งตอนซื้อด้วยยอดเงิน (API ใส่เลขกันซ้ำให้เองจาก request_id) */
    start: (input: { kind: ScanKind; request_id: string; input: Record<string, unknown> }) =>
        api.post<R<typeof scanPayService.start>>("/scan-pay", input),
    status: (id: string) => api.get<R<typeof scanPayService.status>>(`/scan-pay/${seg(id)}`),
    cancel: (id: string) => api.post<R<typeof scanPayService.cancel>>(`/scan-pay/${seg(id)}/cancel`),
};

export const lineStickerApi = {
    catalog: (q?: string, page?: string, tab?: string) => api.get<R<typeof lineStickers.catalog>>("/line-stickers", { q, page, tab, source: "storefront" }),
    melodies: (q?: string, page?: string) => api.get<R<typeof lineStickers.melodies>>("/line-stickers/melodies", { q, page }),
    previews: (kind: "theme" | "emoji", q?: string, page?: string, item?: string) =>
        api.get<R<typeof lineStickers.previews>>(`/line-stickers/previews/${kind}`, { q, page, item }),
    stickerImages: (code: string) => api.get<R<typeof getLineStickerImages>>(`/line-stickers/products/${seg(code)}/preview`),
    quote: (code: string) => api.get<R<typeof lineStickers.quote>>(`/line-stickers/quote/${seg(code)}`),
    recommendations: (code: string) => api.get<R<typeof lineStickers.recommendations>>(`/line-stickers/recommendations/${seg(code)}`),
    checkRecipient: (input: { product_code: string; method: "link" | "contact"; recipient: string }) =>
        api.post<R<typeof lineStickers.checkRecipient>>("/line-stickers/recipient-check", input),
    buy: (input: { product_code: string; recipient_token?: string; recipient_link?: string; present_message?: string; price_satang: number; request_id: string }) =>
        api.post<R<typeof lineStickers.buy>>("/line-stickers/orders", input),
    status: (id: string) => api.get<R<typeof lineStickers.status>>(`/line-stickers/orders/${seg(id)}`),
};

export const adminApi = {
    lineStickers: () => api.get<R<typeof lineStickers.admin>>("/admin/line-stickers"),
    linePriceChecks: (query: Query) => api.get<R<typeof lineStickers.priceChecks>>("/admin/line-stickers/price-checks", query),
    recheckLinePrice: (code: string) => api.post<R<typeof lineStickers.recheckPrice>>(`/admin/line-stickers/price-checks/${seg(code)}/recheck`),
    lookupLineSticker: (q: string) => api.get<R<typeof lineStickers.lookup>>("/admin/line-stickers/lookup", { q }),
    saveLineSticker: (input: unknown) => api.put<R<typeof lineStickers.saveProduct>>("/admin/line-stickers/products", input),
    saveLineMarkup: (input: unknown) => api.put<R<typeof lineStickers.saveMarkup>>("/admin/line-stickers/markup", input),
    saveLinePlannedPrice: (input: unknown) => api.put<R<typeof lineStickers.savePlannedPrice>>("/admin/line-stickers/planned-price", input),
    recheckLineSticker: (id: string) => api.post<R<typeof lineStickers.recheck>>(`/admin/line-stickers/orders/${seg(id)}/recheck`),
    nethinatConnection: () => api.get<R<typeof nethinatConnection.status>>("/admin/line-stickers/connection"),
    nethinatBalance: () => api.get<R<typeof nethinatConnection.balance>>("/admin/line-stickers/connection/balance"),
    saveNethinatKey: (api_key: string) =>
        api.put<R<typeof nethinatConnection.save>>("/admin/line-stickers/connection", { api_key }),
    testNethinatConnection: () => api.post<R<typeof nethinatConnection.test>>("/admin/line-stickers/connection/test", {}),
    gameDeliveryQueue: (recent = false) =>
        api.get<R<typeof gameDeliveryQueue>>("/admin/game-delivery", recent ? { recent: "1" } : undefined),
    runGameDelivery: () => api.post<R<typeof runGameDelivery>>("/admin/game-delivery/run"),
    // day = "YYYY-MM-DD" (เวลาไทย) ไม่ส่ง = วันนี้ · Dashboard ใช้เทียบกับเมื่อวาน
    dashboard: (day?: string) =>
        api.get<R<typeof adminService.dashboard>>("/admin/dashboard", day ? { day } : undefined),
    dashboardSummary: () => api.get<R<typeof adminService.dashboardSummary>>("/admin/dashboard/summary"),
    balanceHolders: (page: number) =>
        api.page<Item<typeof adminService.balanceHolders>>("/admin/dashboard/balances", { page, pageSize: 20 }),
    salesSeries: (days = 14) => api.get<R<typeof adminService.salesSeries>>("/admin/sales-series", { days }),
    // สัดส่วนยอดขาย (กราฟวงกลม Dashboard) → API GET /admin/sales-mix
    salesMix: (days = 30) => api.get<R<typeof adminService.salesMix>>("/admin/sales-mix", { days }),
    salesReport: (query: Query) => api.get<R<typeof opsService.salesReport>>("/admin/reports", query),
    // แถบสรุปยอดขาย 4 ช่องบนหน้ารายงาน → opsService.salesPeriods
    salesPeriods: () => api.get<R<typeof opsService.salesPeriods>>("/admin/reports/periods"),
    auditLogs: (query: Query) => api.page<Item<typeof adminService.auditLogs>>("/admin/audit-logs", query),
    /** CSV download: returns the API's Response to stream through */
    exportCsv: (resource: string, query: Query) => apiFetch("GET", `/admin/export/${seg(resource)}`, { query }),

    setProductStatus: (id: string, status: "active" | "draft") =>
        api.patch<R<typeof opsService.setProductStatus>>(`/admin/products/${seg(id)}/status`, { status }),
    setVariantActive: (id: string, active: boolean) =>
        api.patch<R<typeof opsService.setVariantActive>>(`/admin/variants/${seg(id)}`, { active }),
    /** ลบตัวเลือก → deleted = ลบถาวร · hidden = มีประวัติ จึงซ่อน (กู้คืนได้) */
    removeVariant: (id: string) => api.delete<R<typeof productService.removeVariant>>(`/admin/variants/${seg(id)}`),
    restoreVariant: (id: string) =>
        api.post<R<typeof productService.restoreVariant>>(`/admin/variants/${seg(id)}/restore`, {}),
    media: (page:number,q:string) => api.get<R<typeof mediaService.list>>("/admin/media",{page,q}),
    saveMedia: (input: {path:string;folder:string;label:string}) => api.post<R<typeof mediaService.save>>("/admin/media",input),
    moveMedia: (input: {path:string;folder:string}) => api.patch<R<typeof mediaService.organize>>("/admin/media",input),
    /** ลิงก์อัปโหลดไฟล์เพลงของร้าน → features/admin/music-songs.tsx */
    songUpload: (contentType: string) =>
        api.post<R<typeof opsService.songUpload>>("/admin/uploads/song", { content_type: contentType }),
    assetUpload: (kind: UploadKind, contentType: string) =>
        api.post<R<typeof opsService.assetUpload>>("/admin/uploads", { kind, content_type: contentType }),

    customers: (query: Query) => api.page<Item<typeof userService.search>>("/admin/customers", query),
    customer: (id: string) => api.get<R<typeof opsService.customerDetail>>(`/admin/customers/${seg(id)}`),
    adjustStars: (userId: string, delta: number, note: string) =>
        api.post<R<typeof opsService.adjustStars>>(`/admin/customers/${seg(userId)}/stars`, { delta, note }),
    updateCustomer: (id: string, input: unknown) =>
        api.patch<R<typeof memberService.update>>(`/admin/customers/${seg(id)}`, input),
    /** ประวัติการแก้ไขบัญชี / ลบรูปโปรไฟล์ (API users/member.service.ts) */
    customerHistory: (id: string) => api.get<R<typeof memberService.history>>(`/admin/customers/${seg(id)}/history`),
    removeCustomerAvatar: (id: string) => api.delete(`/admin/customers/${seg(id)}/avatar`),
    customerPassword: (id: string, password: string) =>
        api.post<R<typeof memberService.setPassword>>(`/admin/customers/${seg(id)}/password`, { password }),
    banCustomer: (id: string, reason: string) =>
        api.post<R<typeof memberService.ban>>(`/admin/customers/${seg(id)}/ban`, { reason }),
    unbanCustomer: (id: string) => api.post<R<typeof memberService.unban>>(`/admin/customers/${seg(id)}/unban`),
    /** อีเมลถึงลูกค้า: ช่องทางที่ใช้ + ส่งทดสอบ (API admin/email-admin.service.ts) */
    emailStatus: () => api.get<R<typeof emailAdminService.status>>("/admin/email"),
    emailTest: (to: string) => api.post<R<typeof emailAdminService.test>>("/admin/email/test", { to }),
    // พื้นที่เก็บข้อมูล ใช้ไป/เหลือ/เพดาน → varinzxify-api/src/modules/admin/storage.service.ts
    storage: () => api.get<R<typeof storageService.usage>>("/admin/storage"),
    // สถานะระบบ (หน้า /admin/system ← varinzxify-api/src/modules/admin/system-monitor.ts)
    systemStatus: () => api.get<R<typeof systemStatus>>("/admin/system/status"),
    // ลบสลิป/ประวัติเก่า: ดูยอดที่จะลบ + ลบตอนนี้ → varinzxify-api/src/modules/admin/retention.service.ts
    retention: () => api.get<R<typeof retentionService.status>>("/admin/retention"),
    retentionRun: () => api.post<R<typeof retentionService.run>>("/admin/retention/run", {}),
    /** ตั้งตำแหน่ง / ลบสมาชิก (API users/member.service.ts) · ยอดเติมเงินรวม (API wallet.service.ts topupSummary) */
    setCustomerRole: (id: string, role: string) =>
        api.put<R<typeof memberService.setRole>>(`/admin/customers/${seg(id)}/role`, { role }),
    deleteCustomer: (id: string) => api.delete(`/admin/customers/${seg(id)}`),
    customerTopups: (id: string) =>
        api.get<R<typeof walletService.topupSummary>>(`/admin/customers/${seg(id)}/topups`),
    /** ปรับยอดเงินลูกค้า: kind adjust = เพิ่ม/หักเงิน · refund = คืนเครดิต · note ไม่บังคับ (API wallet.service adjust) */
    adjustBalance: (id: string, deltaSatang: number, note?: string, kind: "adjust" | "refund" = "adjust") =>
        api.post<R<typeof walletService.adjust>>(`/admin/customers/${seg(id)}/balance`, {
            delta_satang: deltaSatang,
            kind,
            note: note || undefined,
        }),
    /** ตั้งยอดเงินใหม่ (หน้าลูกค้า balance-editor.tsx) · expected = ยอดที่เห็นตอนเปิดหน้า กันตั้งทับยอดที่เปลี่ยนไปแล้ว */
    setBalance: (id: string, body: { set_satang: number; expected_satang: number; credit: boolean; note?: string }) =>
        api.post<R<typeof walletService.adjust>>(`/admin/customers/${seg(id)}/balance`, body),
    customerWallet: (id: string, query: Query) =>
        api.page<Item<typeof walletService.history>>(`/admin/customers/${seg(id)}/wallet`, query),
    topups: (status: "pending" | "approved" | "rejected", q?: string) =>
        api.get<R<typeof walletService.topupQueue>>("/admin/wallet/topups", { status, q }),
    qrReconciliation: (q?: string) => api.get<R<typeof walletService.qrQueue>>("/admin/wallet/topups/reconcile", { q }),
    reviewCreditQr: (id: string, note: string) =>
        api.post<R<typeof walletService.reviewQr>>(`/admin/wallet/topups/reconcile/${seg(id)}`, { note }),
    reviewTopup: (input: {
        topup_id: string;
        decision: "approve" | "reject";
        note?: string;
        trans_ref?: string;
        transferred_at?: string;
        verified_amount_satang?: number;
        receiver_account?: string;
    }) => api.post<R<typeof walletService.reviewTopup>>("/admin/wallet/topups/review", input),

    orders: (query: Query) => api.page<Item<typeof orderService.listAdmin>>("/admin/orders", query),
    order: (id: string) => api.get<R<typeof opsService.orderDetail>>(`/admin/orders/${seg(id)}`),
    cancelOrder: (id: string) => api.post<R<typeof opsService.cancelOrder>>(`/admin/orders/${seg(id)}/cancel`),
    resendReceipt: (id: string) => api.post<null>(`/admin/orders/${seg(id)}/resend-receipt`),
    confirmFontEmailSent: (itemId: string) => api.post<{ ok: boolean }>(`/admin/order-items/${seg(itemId)}/font-email-sent`),
    deliverManually: (orderItemId: string, secret: string) =>
        api.post<R<typeof inventoryService.deliverManually>>(`/admin/order-items/${seg(orderItemId)}/deliver`, {
            secret,
        }),
    subscriptions: (query: Query) => api.page<Item<typeof opsService.subscriptionsList>>("/admin/subscriptions", query),

    slips: (status: "pending" | "approved" | "rejected") =>
        api.get<R<typeof opsService.slipQueue>>("/admin/payments/slips", { status }),
    reviewSlip: (input: { slip_id: string; decision: "approve" | "reject"; note?: string }) =>
        api.post<R<typeof paymentService.reviewSlip>>("/admin/payments/slips/review", input),
    slipUrl: (path: string) => api.post<R<typeof paymentService.slipUrl>>("/admin/payments/slips/url", { path }),
    refund: (input: unknown) => api.post<R<typeof paymentService.refund>>("/admin/payments/refunds", input),
    feelFreePay: () => api.get<R<typeof feelFreePaySettings.status>>("/admin/payments/feelfreepay"),
    saveFeelFreePay: (input: { enabled?: boolean; token?: string; query_key?: string }) =>
        api.put<R<typeof feelFreePaySettings.save>>("/admin/payments/feelfreepay", input),
    checkFeelFreePay: (orderId: string) =>
        api.post<{ paid: boolean }>(`/admin/payments/feelfreepay/${seg(orderId)}/check`),

    products: (query: Query) => api.page<Item<typeof opsService.productsList>>("/admin/products", query),
    product: (id: string) => api.get<R<typeof opsService.productDetail>>(`/admin/products/${seg(id)}`),
    saveProduct: (input: unknown, id?: string) =>
        id
            ? api.patch<R<typeof productService.upsert>>(`/admin/products/${seg(id)}`, input)
            : api.post<R<typeof productService.upsert>>("/admin/products", input),
    /** จัดลำดับสินค้า: categoryId = null → สินค้าแนะนำหน้าแรก */
    productOrder: (categoryId: string | null) =>
        api.get<R<typeof productService.orderList>>("/admin/products/order", { category: categoryId ?? undefined }),
    reorderProducts: (ids: string[], categoryId: string | null) =>
        api.post<R<typeof productService.reorder>>("/admin/products/reorder", { ids, category_id: categoryId }),
    resetProductOrder: (categoryId: string | null) =>
        api.post<R<typeof productService.resetOrder>>("/admin/products/order/reset", { category_id: categoryId }),
    archiveProduct: (id: string) => api.delete(`/admin/products/${seg(id)}`),
    productImageUpload: (productId: string, contentType: string) =>
        api.post<R<typeof opsService.productImageUpload>>(`/admin/products/${seg(productId)}/images/upload`, {
            content_type: contentType,
        }),
    productImageAttach: (productId: string, path: string, alt?: string) =>
        api.post<R<typeof opsService.productImageAttach>>(`/admin/products/${seg(productId)}/images`, { path, alt }),
    productImageRemove: (imageId: string) => api.delete(`/admin/product-images/${seg(imageId)}`),

    inventory: () => api.get<R<typeof opsService.inventoryOverview>>("/admin/inventory"),
    worklist: () => api.get<R<typeof worklistService.list>>("/admin/worklist"),
    worklistCounts: () => api.get<R<typeof worklistService.counts>>("/admin/worklist/counts"),
    importStock: (input: InventoryImportInput) =>
        api.post<R<typeof inventoryService.import>>("/admin/inventory", input),
    importStockCsv: (variantId: string, csv: string, batch?: string) =>
        api.postCsv<R<typeof inventoryService.importCsv>>("/admin/inventory", csv, { variant_id: variantId, batch }),
    setStockCounter: (variantId: string, value: number | null) =>
        api.put<R<typeof opsService.setStockCounter>>(`/admin/variants/${seg(variantId)}/stock-counter`, { value }),
    voidStock: (variantId: string, count: number) =>
        api.post<R<typeof opsService.voidAvailableStock>>(`/admin/variants/${seg(variantId)}/void-stock`, { count }),

    reviews: (status: "pending" | "published" | "rejected" = "pending") =>
        api.get<R<typeof opsService.reviewsQueue>>("/admin/reviews", { status }),
    reviewVisibility: (id: string, status: "published" | "rejected") =>
        api.patch<R<typeof reviewService.setVisibility>>(`/admin/reviews/${seg(id)}/visibility`, { status }),
    reviewReply: (id: string, reply: string) =>
        api.post<R<typeof reviewService.reply>>(`/admin/reviews/${seg(id)}/reply`, { reply }),
    reviewPin: (id: string, pinned: boolean) =>
        api.patch<R<typeof reviewService.pin>>(`/admin/reviews/${seg(id)}/pin`, { pinned }),
    moderateReview: (id: string, decision: "published" | "rejected") =>
        api.patch<R<typeof reviewService.moderate>>(`/admin/reviews/${seg(id)}`, { decision }),
    redemptions: () => api.get<R<typeof opsService.redemptionsList>>("/admin/redemptions"),
    setRedemption: (id: string, status: "fulfilled" | "cancelled") =>
        api.patch<R<typeof opsService.setRedemptionStatus>>(`/admin/redemptions/${seg(id)}`, { status }),
    referrals: () => api.get<R<typeof opsService.referralsList>>("/admin/referrals"),

    tickets: (query: Query) => api.page<Item<typeof opsService.ticketsList>>("/admin/support", query),
    ticket: (id: string) => api.get<R<typeof opsService.ticketDetail>>(`/admin/support/${seg(id)}`),
    setTicketStatus: (id: string, status: string) =>
        api.patch<R<typeof opsService.setTicketStatus>>(`/admin/support/${seg(id)}`, { status }),
    replyTicket: (id: string, body: string) =>
        api.post<R<typeof supportService.reply>>(`/admin/support/${seg(id)}/replies`, { body }),
    setClaimStatus: (claimId: string, status: string, note: string) =>
        api.patch<R<typeof supportService.updateClaim>>(`/admin/claims/${seg(claimId)}`, { status, note }),

    broadcast: (input: unknown) => api.post<R<typeof opsService.broadcast>>("/admin/broadcasts", input),

    staff: () => api.get<R<typeof opsService.staffList>>("/admin/staff"),
    grantRole: (customerCode: string, role: "admin" | "secretary" | "staff", grant: boolean) =>
        api.post<R<typeof opsService.grantRoleByCode>>("/admin/staff", { customer_code: customerCode, role, grant }),
    permissionMatrix: () => api.get<R<typeof opsService.permissionMatrix>>("/admin/permissions"),
    setRolePermission: (role: string, permission: string, grant: boolean) =>
        api.put<R<typeof opsService.setRolePermission>>("/admin/permissions", { role, permission, grant }),

    setting: (key: string) => api.get<R<typeof settingsService.getOne>>(`/admin/settings/${seg(key)}`),
    saveSetting: (key: string, value: unknown) =>
        api.put<R<typeof settingsService.updateSetting>>(`/admin/settings/${seg(key)}`, value),
    saveSections: (rows: { key: string; enabled: boolean; sort: number }[]) =>
        api.put<R<typeof settingsService.updateSections>>("/admin/sections", rows),

    resourceMeta: (resource: string) => api.get<ResourceMeta>(`/admin/r/${seg(resource)}/meta`),
    resources: (resource: string, query: Query) =>
        api.page<Item<typeof crudService.list>>(`/admin/r/${seg(resource)}`, query),
    resource: (resource: string, id: string) =>
        api.get<R<typeof crudService.get>>(`/admin/r/${seg(resource)}/${seg(id)}`),
    saveResource: (resource: string, input: unknown, id?: string) =>
        id
            ? api.patch<R<typeof crudService.save>>(`/admin/r/${seg(resource)}/${seg(id)}`, input)
            : api.post<R<typeof crudService.save>>(`/admin/r/${seg(resource)}`, input),
    toggleResource: (resource: string, id: string, field: string, value: boolean) =>
        api.patch<R<typeof crudService.toggle>>(`/admin/r/${seg(resource)}/${seg(id)}/toggle`, { field, value }),
    deleteResource: (resource: string, id: string) => api.delete(`/admin/r/${seg(resource)}/${seg(id)}`),
};
// ที่ปรึกษาร้าน (app/admin/advisor)
export const advisorApi = {
    overview: () => api.get<R<typeof advisorService.overview>>("/admin/advisor"),
    update: (input: unknown) => api.put<R<typeof advisorService.update>>("/admin/advisor", input),
    ask: (question: string) => api.post<R<typeof advisorService.ask>>("/admin/advisor/ask", { question }),
};

export const secretaryApi = {
    customer: () => api.get<SecretaryCustomer>("/secretary"),
    customerChat: (input: SecretaryMessage) => api.post<SecretaryReply>("/secretary/chat", input),
    storefront: (input: SecretaryMessage & { persona: string }) =>
        api.post<{ answer: string; links: { label: string; href: string }[] }>("/secretary/storefront", input),
    admin: () => api.get<SecretaryAdmin>("/admin/secretary"),
    testGemini: () => api.post<{ connected: boolean }>("/admin/secretary/gemini/test", {}),
    adminChat: (input: SecretaryMessage) => api.post<SecretaryReply>("/admin/secretary/chat", input),
    update: (input: SecretarySettings) => api.put<SecretarySettings>("/admin/secretary", input),
    work: () => api.get<R<typeof worklistService.counts>>("/admin/secretary/work"),
    financial: (period: SalesPeriod) =>
        api.post<SecretaryFinancial>("/admin/secretary/financial", { confirmed: true, period }),
};

/* ---------- ศูนย์คู่มือ: บทความจากหลังบ้าน (varinzxify-api/src/modules/help/README.md) ---------- */
export const helpApi = {
    /** บทความที่เผยแพร่ · admin ต้องเป็นทีมงาน */
    published: (audience: "admin" | "customer") =>
        api.get<R<typeof helpService.listPublished>>("/help/articles", { audience }),
    all: () => api.get<R<typeof helpService.listAll>>("/admin/help/articles"),
    get: (id: string) => api.get<R<typeof helpService.get>>(`/admin/help/articles/${seg(id)}`),
    create: (input: HelpArticleInput) => api.post<R<typeof helpService.create>>("/admin/help/articles", input),
    update: (id: string, input: HelpArticleInput) =>
        api.put<R<typeof helpService.update>>(`/admin/help/articles/${seg(id)}`, input),
    remove: (id: string) => api.delete(`/admin/help/articles/${seg(id)}`),
};

/** หมวดหมู่แบบต้นไม้ (หน้า /admin/categories) ← varinzxify-api/src/modules/categories · สิทธิ์ products.manage */
export const categoryAdminApi = {
    list: () => api.get<R<typeof categoryService.adminList>>("/admin/categories"),
    create: (input: CategoryCreate) => api.post<R<typeof categoryService.create>>("/admin/categories", input),
    move: (id: string, parentId: string | null) =>
        api.post<R<typeof categoryService.move>>(`/admin/categories/${seg(id)}/move`, { parent_id: parentId }),
    reorder: (ids: string[], featured: boolean) =>
        api.post<R<typeof categoryService.reorder>>("/admin/categories/reorder", { ids, featured }),
    flags: (id: string, flags: CategoryFlags) =>
        api.put<R<typeof categoryService.setFlags>>(`/admin/categories/${seg(id)}/flags`, flags),
};
