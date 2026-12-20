import type { CartLine, CartOwner } from './types/cart.type';
export declare const cartRepository: {
    find(owner: CartOwner): Promise<string | null>;
    findOrCreate(owner: CartOwner): Promise<string>;
    lines(cartId: string): Promise<CartLine[]>;
    upsertLine(cartId: string, variantId: string, quantity: number, playerUid: string, playerServer?: string, maximum?: number, fontUpgradeFrom?: string | null): Promise<void>;
    setQuantity(cartId: string, itemId: string, quantity: number): Promise<void>;
    clear(cartId: string): Promise<void>;
    /** ย้ายตะกร้าผู้เยี่ยมชมเข้าบัญชีหลังล็อกอิน */
    merge(anonToken: string, userId: string): Promise<void>;
};
