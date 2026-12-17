import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
declare const pricing: z.ZodObject<{
    code: z.ZodEnum<{
        business: "business";
        pro: "pro";
        starter: "starter";
    }>;
    monthly_satang: z.ZodNumber;
    theme_satang: z.ZodNumber;
    enabled: z.ZodBoolean;
    storage_mb: z.ZodNumber;
    staff_limit: z.ZodNumber;
    ai_daily: z.ZodNumber;
}, z.core.$strict>;
export type RentalPlan = Omit<z.infer<typeof pricing>, 'monthly_satang'> & {
    monthly_satang: number | null;
    features: string[];
};
export type RentalStore = {
    id: string;
    slug: string;
    plan: string;
    status: string;
    support_until: string | null;
    paid_until: string | null;
    auto_renew: boolean;
};
export type RentalBill = {
    id: string;
    store_id: string | null;
    state: string;
    amount_satang: number;
    kind: string;
    due_at: string;
    created_at: string;
};
export type RentalOverview = {
    plans: RentalPlan[];
    stores: RentalStore[];
    bills: RentalBill[];
    history: RentalBill[];
    revenue: number;
    balance: number;
    events: {
        id: number;
        created_at: string;
        action: string;
        store_id: string | null;
        detail: Record<string, unknown>;
    }[];
};
export type RentalResponse = {
    reference?: string;
    qr?: string;
    expires?: string;
    paid?: boolean;
    support?: Record<string, unknown>;
    id?: string;
};
export declare function assertPlatformOwner(actor: Actor): void;
export declare const rentalController: import("../../common/router/router").Route[];
export {};
