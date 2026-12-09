import type { CartOwner, CartView } from './types/cart.type';
export declare const cartService: {
    get(owner: CartOwner | null): Promise<CartView>;
    add(owner: CartOwner, input: unknown): Promise<CartView>;
    update(owner: CartOwner, input: unknown): Promise<CartView>;
    clear(owner: CartOwner): Promise<void>;
    merge: (anonToken: string, userId: string) => Promise<void>;
};
