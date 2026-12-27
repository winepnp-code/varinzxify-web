/**
 * หลังบ้าน /admin/partners: เปิดเว็บเช่า ออกคีย์ ปิดคีย์ (หน้าเว็บ app/admin/partners)
 * ดูได้ด้วย settings.manage · ออก/ปิดคีย์ได้เฉพาะ super admin เพราะคีย์ใช้เงินในกระเป๋าของบัญชีที่ผูกไว้ได้
 */
import { type Actor } from '../../common/guards/actor.guard';
export declare const partnerAdmin: {
    list(actor: Actor | null): Promise<{
        can_edit: boolean;
        api_url: string;
        partners: {
            id: string;
            name: string;
            active: boolean;
            email: string | null;
            balance_satang: number;
            reseller: boolean;
            keys: {
                id: string;
                prefix: string;
                last_used_at: string | null;
                created_at: string;
            }[];
        }[];
        orders: {
            id: string;
            order_no: string;
            status: string;
            amount_satang: number;
            created_at: string;
            partner: string;
        }[];
    }>;
    /** สร้างเว็บเช่า + คีย์แรก → คืนคีย์เต็มครั้งเดียว */
    create(actor: Actor | null, input: unknown): Promise<{
        id: string;
        key: string;
    }>;
    /** ออกคีย์เพิ่ม (คีย์เดิมยังใช้ได้จนกว่าจะปิด → เปลี่ยนคีย์ได้โดยเว็บไม่สะดุด) */
    addKey(actor: Actor | null, merchantId: string): Promise<{
        id: string;
        key: string;
    }>;
    revokeKey(actor: Actor | null, keyId: string): Promise<{
        id: string;
    }>;
    setActive(actor: Actor | null, merchantId: string, input: unknown): Promise<{
        id: string;
        active: boolean;
    }>;
};
