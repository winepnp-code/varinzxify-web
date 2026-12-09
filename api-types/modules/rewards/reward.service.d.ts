import { type Actor } from '../../common/guards/actor.guard';
import type { StarCard, StarHistoryItem } from './types/reward.type';
export declare const rewardService: {
    card(actor: Actor | null): Promise<StarCard>;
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
