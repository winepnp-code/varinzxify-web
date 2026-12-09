import type { PGlite } from '@electric-sql/pglite';
export declare function signJwt(payload: Record<string, unknown>): string;
export declare function verifyJwt(token: string): Record<string, unknown> | null;
export interface AuthReply {
    status: number;
    body: unknown;
}
export declare function handleAuth(db: PGlite, method: string, path: string, url: URL, headers: Headers, body: Record<string, unknown>, issuer: string, trusted?: boolean): Promise<AuthReply>;
