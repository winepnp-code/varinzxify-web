import { z } from 'zod';
export declare const presentMessage: z.ZodString;
export declare function lineRecipientCapabilities(code?: string): {
    available: boolean;
    contact_bot_url: null;
    mode: 'friend_link_at_delivery';
} | {
    available: boolean;
    contact_bot_url: string | null;
    mode: 'verified';
};
/** ตรวจชื่อผ่าน API ที่ร้านได้รับสิทธิ์โดยเฉพาะ คำขอนี้ไม่สร้างออเดอร์หรือเรียก API สั่งซื้อ */
export declare function verifyLineRecipient(userId: string, input: unknown): Promise<{
    display_name: string;
    picture_url: string | null;
    recipient_token: string;
    expires_at: string;
}>;
export declare function checkedLineRecipient(userId: string, productCode: string, token?: string): string;
/** เก็บข้อความพร้อมผู้รับในคิวเดิมและอ่านออเดอร์เดิมที่เก็บผู้รับอย่างเดียวได้ */
export declare function encryptLineDelivery(recipient: string, message?: string): string;
export declare function decryptLineDelivery(payload: string): {
    recipient: string;
    present_message?: string;
};
