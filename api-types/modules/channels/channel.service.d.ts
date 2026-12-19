import { type ChannelDef } from './channel.registry';
/**
 * ช่องทางขาย / โหมดหน้าเว็บ
 *   ใช้โดย: channel.controller.ts (GET /api/v1/channels ...)
 *   หน้าเว็บมีตัวคำนวณแบบเดียวกันใน varinzxify-client/src/lib/channels.ts (อ่านจาก settings ที่โหลดอยู่แล้ว)
 */
export declare const channelService: {
    /** รายการช่องทางที่เปิด + โหมดหน้าแรก (ให้แอป/เว็บอื่นรู้ว่าร้านนี้มีอะไรขาย) */
    list(): Promise<{
        home: "bills" | "cards" | "fonts" | "games" | "line-stickers" | "mobile" | "shop" | "topup";
        items: {
            key: "bills" | "cards" | "fonts" | "games" | "line-stickers" | "mobile" | "shop" | "topup";
            label: string;
            href: string;
            kind: "app" | "bill" | "card" | "font" | "game" | "mobile" | null;
            api: string[];
        }[];
    }>;
    /** ปิดช่องทางนี้อยู่ → 404 (กันเรียก API ตรงของช่องทางที่ปิด) */
    assertOn(key: string): Promise<ChannelDef>;
    /** สินค้าของช่องทางแบบแคตตาล็อก (เติมเกม/ฟอนต์) = รายการสินค้าเดิม กรองด้วย kind */
    products(key: string, query: Record<string, unknown>): Promise<{
        items: import("../products").ProductListItem[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
};
