import { z } from 'zod';
export declare const redeemInput: z.ZodObject<{
    reward_id: z.ZodUUID;
    request_key: z.ZodUUID;
}, z.core.$strip>;
