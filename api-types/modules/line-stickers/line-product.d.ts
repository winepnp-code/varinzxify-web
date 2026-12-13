import { z } from 'zod';
export declare const lineStickerProductCode: z.ZodString;
export declare const lineThemeProductCode: z.ZodString;
export declare const lineEmojiId: z.ZodString;
export declare const lineGiftProductCode: z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodString, z.ZodString]>;
export declare function lineGiftShop(code: string): 'stickershop' | 'themeshop' | 'emojishop' | 'melodyshop';
export declare function lineChecksAtDelivery(code: string): boolean;
export declare function linePartnerProductId(code: string): string;
