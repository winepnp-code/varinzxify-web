/**
 * ช่องทางเติมเกมโดยเฉพาะ (API แยก /api/v1/game-topup) — ภาพรวมใน README.md โฟลเดอร์นี้
 *
 * หน้าร้าน: รายชื่อเกม → แพ็กเกจของเกม → กรอก UID/เซิร์ฟเวอร์ → จ่ายด้วยยอดเงินทันที → ติดตามสถานะ
 * หลังบ้าน: สถานะการเชื่อม wePAY + ยอดเงิน, นำเข้าเกมจาก wePAY เป็นสินค้า, จัดการงานที่ค้างตรวจ
 *
 * ใช้ระบบเดิมทั้งหมด: สินค้า (kind game), place_order, กระเป๋าเงิน, คิว game_delivery_jobs
 */
import { type Actor } from '../../common/guards/actor.guard';
export declare const gameTopupService: {
    /** GET /game-topup/games — เกมที่เปิดขาย + ราคาเริ่มต้น */
    games(): Promise<{
        live: boolean;
        items: {
            company_id: string;
            slug: string;
            name: string;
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
    game(slug: string): Promise<{
        live: boolean;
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
        packages: {
            variant_id: string;
            name: string;
            price_satang: number;
            original_price_satang: number | null;
        }[];
    }>;
    /** POST /game-topup/orders — สั่ง + จ่ายด้วยยอดเงิน + ส่งเข้าคิวเติมทันที */
    order(actor: Actor | null, input: unknown, ip: string): Promise<{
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
            status: string;
            refunded_satang: number | null;
        }[];
    }>;
    /** GET /admin/game-topup/provider — ตั้งค่าครบไหม, เปิดขายไหม, ยอดเงิน wePAY */
    provider(actor: Actor | null): Promise<{
        configured: boolean;
        source: "admin" | "env" | null;
        enabled: boolean;
        live: boolean;
        settings: import("./game-topup.rules").GameTopupSettings;
        balance_baht: number | null;
        balance_error: string | null;
        games_imported: number;
        callback_url: string;
    }>;
    /** GET /admin/game-topup/catalog — เกมทั้งหมดจาก wePAY + เกมไหนนำเข้าแล้ว */
    catalog(actor: Actor | null): Promise<{
        company_id: string;
        name: string;
        packages: number;
        available: number;
        min_price: number | null;
        needs_server: boolean;
        imported: {
            slug: string;
            status: string;
        } | null;
    }[]>;
    /** POST /admin/game-topup/import — สร้าง/อัปเดตสินค้าเกมจากข้อมูล wePAY (ราคาขาย = ทุน + กำไร %) */
    importGame(actor: Actor | null, input: unknown): Promise<{
        product_id: string;
        slug: string;
        packages: number;
        disabled: number;
    }>;
    /** POST /admin/game-topup/jobs/:item — ลองใหม่ / ยืนยันว่าเติมสำเร็จ / คืนเงิน (งานที่ยังไม่จบ) */
    jobAction(actor: Actor | null, itemId: string, input: unknown): Promise<{
        ok: boolean;
    }>;
};
