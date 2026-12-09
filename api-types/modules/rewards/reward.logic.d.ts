/** ตรรกะล้วนของบัตรสะสมดาว (ทดสอบได้โดยไม่ต้องมีฐานข้อมูล) */
export declare function cardProgress(stars: number, slots: number, cheapestReward: number | null): {
    filled: number;
    to_next_reward: number | null;
};
