import { z } from 'zod';
export declare const addCartItem: z.ZodObject<{
    variant_id: z.ZodUUID;
    quantity: z.ZodDefault<z.ZodNumber>;
    player_uid: z.ZodOptional<z.ZodString>;
    player_server: z.ZodOptional<z.ZodString>;
    upgrade_license_id: z.ZodOptional<z.ZodUUID>;
}, z.core.$strip>;
export declare const updateCartItem: z.ZodObject<{
    item_id: z.ZodUUID;
    quantity: z.ZodNumber;
}, z.core.$strip>;
