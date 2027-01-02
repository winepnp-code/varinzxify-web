/**
 * ช่องทางเติมเกมโดยเฉพาะ (API แยก /api/v1/game-topup) — ภาพรวมใน README.md โฟลเดอร์นี้
 *
 * หน้าร้าน: รายชื่อเกม → แพ็กเกจของเกม → กรอก UID/เซิร์ฟเวอร์ → จ่ายด้วยยอดเงินทันที → ติดตามสถานะ
 * หลังบ้าน: สถานะการเชื่อม wePAY + ยอดเงิน, นำเข้าเกมจาก wePAY เป็นสินค้า, จัดการงานที่ค้างตรวจ
 *
 * ใช้ระบบเดิมทั้งหมด: สินค้า (kind game), place_order, กระเป๋าเงิน, คิว game_delivery_jobs
 */
import { type Actor } from '../../common/guards/actor.guard';
import { gameTopupReport } from './game-topup.report';
import { type TopupRoute } from './game-topup.rules';
import { type WepayType } from './topup-pricing';
import { type BillMeta } from './wepay.client';
export declare function typeOfKind(kind: string | undefined): WepayType;
export declare const gameTopupService: {
    /** GET /game-topup/games?type=game|mobile|card — ค่ายที่เปิดขาย + ราคาเริ่มต้น (ไม่ส่ง = เกม) */
    games(kind?: string, actor?: Actor | null): Promise<{
        live: boolean;
        type: "billpay" | "cashcard" | "gtopup" | "mtopup";
        items: {
            company_id: string;
            slug: string;
            name: string;
            sort: number;
            image: {
                storage_path: string;
                alt: string | null;
                sort: number;
            } | null;
            from_satang: number | null;
            packages: number;
        }[];
    }>;
    /** GET /game-topup/games/:slug — แพ็กเกจ + เซิร์ฟเวอร์ + คำแนะนำการกรอก UID */
    game(slug: string, actor?: Actor | null): Promise<{
        live: boolean;
        by_staff: boolean;
        type: "billpay" | "cashcard" | "gtopup" | "mtopup";
        input: "bill" | "none" | "phone" | "uid";
        company_id: string;
        product_id: string;
        slug: string;
        name: string;
        description: string | null;
        image: {
            storage_path: string;
            alt: string | null;
            sort: number;
        } | null;
        servers: {
            value: string;
            name: string;
        }[];
        needs_server: boolean;
        uid_hint: string;
        bill: BillMeta | null;
        packages: {
            variant_id: string;
            face_satang: number;
            name: string;
            price_satang: number;
            original_price_satang: number | null;
        }[];
    }>;
    /** เกม + แพ็กเกจที่พาร์ทเนอร์สั่งได้ (modules/partner) · ราคา = ที่บัญชีนี้จ่ายจริง */
    partnerCatalog(actor: Actor): Promise<{
        live: boolean;
        items: {
            product: string;
            name: string;
            needs_server: boolean;
            servers: {
                value: string;
                name: string;
            }[];
            uid_hint: string;
            packages: {
                package: string;
                name: string;
                price_satang: number;
            }[];
        }[];
    }>;
    /** รหัสแพ็กเกจของพาร์ทเนอร์ → variant ที่ขายอยู่ */
    partnerVariant(code: string): Promise<string>;
    /** POST /game-topup/orders — สั่ง + จ่ายด้วยยอดเงิน + ส่งเข้าคิวเติมทันที */
    order(actor: Actor | null, input: unknown, ip: string, 
    /** สั่งผ่าน API พาร์ทเนอร์ (modules/partner) · จำกัดความถี่ต่อคีย์มาแล้ว */
    partner?: {
        merchantId: string;
        reference?: string;
    }, 
    /** สแกนจ่าย (modules/scan-pay): สร้างคำสั่งซื้อรอจ่ายไว้ ยังไม่ตัดเงิน */
    hold?: boolean): Promise<{
        order_id: string;
        order_no: string;
        amount_satang: number;
        status: import("../../database").OrderStatus;
    }>;
    /** GET /game-topup/orders/:id — สถานะเติมเกมของคำสั่งซื้อ (เจ้าของเท่านั้น คนอื่น 404) */
    status(actor: Actor | null, orderId: string): Promise<{
        order_id: string;
        order_no: string;
        order_status: import("../../database").OrderStatus;
        amount_satang: number;
        items: {
            name: string;
            player_uid: string | null;
            player_server: string | null | undefined;
            bill_amount_satang: number | null;
            status: string;
            by_staff: boolean;
            refunded_satang: number | null;
        }[];
    }>;
    /** GET /admin/game-topup/provider — ตั้งค่าครบไหม, เปิดขายไหม, ยอดเงิน wePAY */
    provider(actor: Actor | null): Promise<{
        configured: boolean;
        source: "admin" | "env" | null;
        enabled: boolean;
        live: boolean;
        main_shop: boolean;
        settings: import("./game-topup.rules").GameTopupSettings;
        balance_baht: number | null;
        balance_error: string | null;
        games_imported: number;
        callback_url: string;
    }>;
    /** GET /admin/game-topup/catalog?type= — ค่ายทั้งหมดจาก wePAY + นำเข้าแล้วไหม + ส่วนลด/ตัวอย่างราคา */
    catalog(actor: Actor | null, typeParam?: string): Promise<{
        type: "billpay" | "cashcard" | "gtopup" | "mtopup";
        company_id: string;
        name: string;
        packages: number;
        available: number;
        min_price: number | null;
        needs_server: boolean;
        discount_percent: number;
        example_100: {
            sale_satang: number;
            cost_satang: number;
            profit_satang: number;
        };
        bill: BillMeta | null;
        amounts: {
            price: number;
            label: string;
        }[] | undefined;
        imported: {
            slug: string;
            status: string;
        } | null;
    }[]>;
    /** POST /admin/game-topup/import — สร้าง/อัปเดตสินค้าจากข้อมูล wePAY (ราคาตามกฎกำไร topup-pricing.ts) */
    /** นำเข้าทีละชุด ปัญหารายค่ายไม่ยกเลิกงานของค่ายอื่น */
    importBatch(actor: Actor | null, input: unknown): Promise<{
        company: string;
        status: string;
        packages: number;
    }[]>;
    importGame(actor: Actor | null, input: unknown): Promise<{
        product_id: string;
        slug: string;
        status: "active" | "archived" | "draft" | "out_of_stock";
        packages: number;
        skipped: number;
        disabled: number;
    }>;
    /** GET /admin/game-topup/pricing — กฎกำไรทั้งหมด + ส่วนลดที่รู้ + ตัวอย่างราคา 100 บาทของแต่ละประเภท */
    pricing(actor: Actor | null): Promise<{
        rules: {
            mode: "cost_plus" | "face_plus";
            round: "baht" | "five" | "none";
            cap_at_face: boolean;
            type: WepayType;
            company_id: string;
            markup_percent: number;
            markup_baht: number;
            agent_markup_percent: number | null;
            agent_markup_baht: number | null;
        }[];
        rates: import("./topup-pricing").RateRow[];
        defaults: {
            type: "billpay" | "cashcard" | "gtopup" | "mtopup";
            rule: {
                mode: "cost_plus" | "face_plus";
                markup_percent: number;
                markup_baht: number;
                round: "baht" | "five" | "none";
                cap_at_face: boolean;
                agent_markup_percent?: number | null | undefined;
                agent_markup_baht?: number | null | undefined;
            };
            example_100: {
                sale_satang: number;
                cost_satang: number;
                profit_satang: number;
            };
        }[];
    }>;
    /** PUT /admin/game-topup/pricing — ตั้งกฎกำไร (ทั้งประเภทหรือรายค่าย) แล้วคำนวณราคาใหม่ทันที */
    savePricing(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
        sync: {
            rates_checked: number;
            updated: number;
            disabled: number;
            enabled: number;
            errors: number;
        };
    }>;
    /** GET /admin/game-topup/routes — เกมที่นำเข้าแล้ว + ช่องทางเติมตอนนี้ (อ่านจากฐานข้อมูล wePAY ล่มก็สลับได้) */
    routes(actor: Actor | null): Promise<{
        company_id: string;
        name: string;
        route: TopupRoute;
    }[]>;
    /** PUT /admin/game-topup/route — สลับช่องทางเติม มีผลกับรายการที่จ่ายเงินหลังจากนี้เท่านั้น */
    saveRoute(actor: Actor | null, input: unknown): Promise<{
        updated: number;
        route: "seller" | "wepay";
    }>;
    /** PUT /admin/game-topup/rates — แอดมินกรอกส่วนลดเอง (null = ล้างค่าที่กรอก ให้ซิงก์เรียนรู้ใหม่) */
    saveRate(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
        sync: {
            rates_checked: number;
            updated: number;
            disabled: number;
            enabled: number;
            errors: number;
        };
    }>;
    /** POST /admin/game-topup/sync — ซิงก์ราคา/ส่วนลดจาก wePAY ตอนนี้ (ปกติ cron ทำทุก 10 นาที) */
    sync(actor: Actor | null): Promise<{
        rates_checked: number;
        updated: number;
        disabled: number;
        enabled: number;
        errors: number;
    }>;
    /** GET /admin/game-topup/report?days= — กำไร/ต้นทุนรายวัน (game-topup.report.ts) */
    report: typeof gameTopupReport;
    /** GET /admin/game-topup/sync-log — ประวัติการเปลี่ยนราคา 100 รายการล่าสุด */
    syncLog(actor: Actor | null): Promise<{
        active: any;
        company_id: any;
        created_at: any;
        id: any;
        new_cost_satang: any;
        new_price_satang: any;
        old_cost_satang: any;
        old_price_satang: any;
        reason: any;
        type: any;
        variant_code: any;
    }[]>;
    /** POST /admin/game-topup/jobs/:item — ลองใหม่ / ยืนยันว่าเติมสำเร็จ / คืนเงิน (งานที่ยังไม่จบ) */
    jobAction(actor: Actor | null, itemId: string, input: unknown): Promise<{
        ok: boolean;
    }>;
};
