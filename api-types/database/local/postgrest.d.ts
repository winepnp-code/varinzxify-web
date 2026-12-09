import type { PGlite } from '@electric-sql/pglite';
/** หลัง migration ใหม่ต้องอ่าน schema ใหม่ */
export declare function resetSchemaCache(db: PGlite): void;
export declare class RestError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details: string | null;
    readonly hint: string | null;
    constructor(status: number, code: string, message: string, details?: string | null, hint?: string | null);
    body(): {
        code: string;
        message: string;
        details: string | null;
        hint: string | null;
    };
}
export declare function toRestError(err: unknown): RestError;
export interface RestRequest {
    method: string;
    path: string;
    query: URLSearchParams;
    headers: Headers;
    body: unknown;
}
export interface RestResponse {
    status: number;
    body: unknown;
    headers?: Record<string, string>;
    empty?: boolean;
}
export declare function handleRest(db: PGlite, req: RestRequest): Promise<RestResponse>;
