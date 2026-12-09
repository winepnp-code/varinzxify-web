import "server-only";

import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { CART_COOKIE } from "@/lib/api/client";
import { getActor } from "@/lib/auth";

/**
 * Anonymous carts: a random token in an httpOnly cookie, sent to the API as X-Cart-Token.
 * Signed-in users don't need it; the API uses their account.
 */
export async function ensureCartToken(): Promise<void> {
    if (await getActor()) return;
    const store = await cookies();
    if (store.get(CART_COOKIE)?.value) return;
    store.set(CART_COOKIE, randomBytes(24).toString("base64url"), {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
    });
}

/** Whether there is a cart to look at (signed in, or a guest with a cart cookie) */
export async function hasCart(): Promise<boolean> {
    if (await getActor()) return true;
    return Boolean((await cookies()).get(CART_COOKIE)?.value);
}

export async function clearCartToken(): Promise<void> {
    (await cookies()).delete(CART_COOKIE);
}
