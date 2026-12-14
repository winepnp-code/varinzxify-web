export const OAUTH_RETURN_COOKIE = "vzx_oauth_return";
export const OAUTH_CALLBACK = "/auth/callback";

// ใช้กติกาเดียวกันทั้งหน้า /login และ /auth/callback รวมถึงหลัง URL ถูกปรับรูปแบบโดยเบราว์เซอร์
export function loginDestination(next: unknown): string {
    const fallback = "/account";
    if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || /[\\\x00-\x1f]/.test(next)) {
        return fallback;
    }
    const url = new URL(next, "https://store.invalid");
    return url.pathname.startsWith("//") ? fallback : url.pathname + url.search + url.hash;
}
