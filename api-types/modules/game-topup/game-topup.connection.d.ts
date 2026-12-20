import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const UNLOCK_PHRASE = "\u0E1B\u0E25\u0E14\u0E25\u0E47\u0E2D\u0E01";
export declare const wepayConnectionInput: z.ZodObject<{
    username: z.ZodString;
    password: z.ZodString;
    server_ip: z.ZodString;
}, z.core.$strip>;
/**
 * IP ขาออกของเซิร์ฟเวอร์ API ตอนนี้ (ค่าที่ wePAY เห็น) — ถามบริการสาธารณะ ส่งไปแค่คำขอเปล่า ไม่มีข้อมูลร้าน
 * ตั้งบริการอื่นได้ด้วย env SERVER_IP_ECHO_URL (ต้องตอบ JSON { ip })
 * ตั้ง WEPAY_PROXY_URL → ถามผ่าน proxy เดียวกับที่เรียก wePAY = ได้ IP คงที่ที่ wePAY เห็นจริง (wepay.http.ts)
 */
export declare function serverOutboundIp(): Promise<string | null>;
export declare function clearServerIpCache(): void;
export declare const wepayConnection: {
    status(actor: Actor | null): Promise<{
        source: "admin" | "env" | "none";
        configured: boolean;
        username: string | null;
        server_ip: string | null;
        current_ip: string | null;
        via_proxy: boolean;
        ip_match: boolean | null;
        locked: boolean;
        locked_at: string | null;
        updated_at: string | null;
        can_edit: boolean;
        api_url: string;
        api_public: boolean;
        unlock_phrase: string;
    }>;
    save(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
        locked: boolean;
    }>;
    unlock(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
        locked: boolean;
    }>;
    test(actor: Actor | null): Promise<{
        ok: boolean;
        balance_baht: number;
        message: string;
    } | {
        ok: boolean;
        balance_baht: null;
        message: string;
    }>;
};
