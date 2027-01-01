import { type Actor } from '../../common/guards/actor.guard';
import type { MyReferrals, ReferralRow, ReferralStatus } from './types/referral.type';
/**
 * ชวนเพื่อนได้เครดิต → README.md ในโฟลเดอร์นี้
 *   ยอดที่นับและการจ่ายรางวัลอยู่ในฐานข้อมูล (migration 20270211000000_referral_credit.sql) ไฟล์นี้แค่อ่านมาแสดง
 */
type Row = Omit<ReferralRow, 'status'>;
/** สถานะของการชวน 1 คู่ (ใช้ทั้งหน้าลูกค้าและหลังบ้าน) */
export declare function referralStatus(r: Pick<Row, 'rewarded_at' | 'referrer_reward_satang' | 'ready_satang' | 'waiting_satang'>, minSpendBaht: number): ReferralStatus;
export declare const referralService: {
    /** หน้า /account/referrals */
    mine(actor: Actor | null): Promise<MyReferrals>;
    /** ผูกคนชวนหลังสมัครด้วย Google / Discord (หน้าเว็บ /auth/callback) · บัญชีเก่า = claimed false ไม่ถือเป็นข้อผิดพลาด */
    claim(actor: Actor | null, input: unknown): Promise<{
        claimed: boolean;
    }>;
    /** หลังบ้าน: 200 รายการล่าสุดทั้งร้าน พร้อมยอดที่นับได้ */
    adminList(actor: Actor | null): Promise<ReferralRow[]>;
    /** งานวันละครั้ง (jobs/index.ts → referral-rewards) */
    payRewards(): Promise<{
        rewarded: number;
    }>;
};
export {};
