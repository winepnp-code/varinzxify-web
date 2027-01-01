/** กติกาที่ลูกค้าเห็นได้ (ไม่มีเกณฑ์กำไรของร้าน) — หน่วยบาท */
export interface ReferralOffer {
    referrer_baht: number;
    friend_baht: number;
    min_spend_baht: number;
    hold_days: number;
    max_per_month: number;
}
/** saving = ยอดยังไม่ครบ · holding = ยอดครบแล้วแต่รอครบวัน · queued = ครบแล้วรอรอบจ่าย · paid = ได้เครดิต · stars = ได้เป็นดาวตามกติกาเดิม */
export type ReferralStatus = 'saving' | 'holding' | 'queued' | 'paid' | 'stars';
/** เพื่อนที่ชวนมา: ชื่อปิดบางส่วน ไม่บอกยอดซื้อของเพื่อน */
export interface InvitedFriend {
    id: string;
    name: string;
    created_at: string;
    rewarded_at: string | null;
    reward_satang: number;
    status: ReferralStatus;
}
export interface MyReferrals {
    code: string;
    offer: ReferralOffer;
    friends: InvitedFriend[];
    earned_satang: number;
    /** โบนัสของตัวเองเมื่อสมัครผ่านลิงก์เพื่อน (null = ไม่ได้มาจากลิงก์ชวน) */
    bonus: {
        status: ReferralStatus;
        reward_satang: number;
        ready_satang: number;
        waiting_satang: number;
    } | null;
}
/** แถวในหน้าหลังบ้าน /admin/referrals */
export interface ReferralRow {
    id: string;
    created_at: string;
    rewarded_at: string | null;
    referrer_reward_satang: number | null;
    friend_reward_satang: number | null;
    referrer_code: string;
    referee_code: string;
    referee_name: string;
    ready_satang: number;
    waiting_satang: number;
    status: ReferralStatus;
}
