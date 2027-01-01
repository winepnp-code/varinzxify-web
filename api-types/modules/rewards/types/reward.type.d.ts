export interface StarCard {
    customer_code: string;
    stars: number;
    slots: number;
    /** ดาวในบัตรใบปัจจุบัน (0..slots) */
    filled: number;
    /** ต้องสะสมอีกกี่ดวงจึงเริ่มใช้เป็นส่วนลดได้ (star_rules.min_use_stars) */
    to_next_reward: number | null;
    next_expiry: {
        stars: number;
        at: string;
    } | null;
}
/** ดาวที่ใช้ลดตะกร้าปัจจุบันได้ (0 = ใช้ไม่ได้) */
export interface UsableStars {
    stars: number;
    discount_satang: number;
}
export interface StarHistoryItem {
    id: string;
    delta: number;
    reason: string;
    expires_at: string | null;
    created_at: string;
}
