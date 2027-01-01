import { type Actor } from '../../common/guards/actor.guard';
import type { CartOwner } from '../cart/types/cart.type';
import type { StarCard, StarHistoryItem, UsableStars } from './types/reward.type';
export declare const rewardService: {
    card(actor: Actor | null): Promise<StarCard>;
    /** ดาวที่ใช้ลดตะกร้านี้ได้ (1 ดาว = 1 บาท) ตัวเลขเดียวกับตอนตัดจริงใน place_order_with_stars */
    usable(actor: Actor | null, owner: CartOwner | null): Promise<UsableStars>;
    history(actor: Actor | null, limit?: number): Promise<StarHistoryItem[]>;
    redeem(actor: Actor | null, input: unknown): Promise<{
        redemption_id: string;
    }>;
    redemptions(actor: Actor | null): Promise<{
        created_at: any;
        id: any;
        reward: {
            name: any;
        }[];
        stars_spent: any;
        status: any;
    }[]>;
};
