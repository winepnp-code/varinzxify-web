import { z } from 'zod';
/**
 * มาตรฐานเดียวกันทุก API (สเปกข้อ 16):
 * - สำเร็จ:   { "data": ..., "meta"?: { page, pageSize, total, totalPages } }
 * - ผิดพลาด: { "error": { "code": "snake_case", "message": "ภาษาคน", "details"?: ... } }
 * - Status: 200 อ่าน/แก้, 201 สร้าง, 400 รูปแบบผิด, 401 ไม่ได้ล็อกอิน, 403 ไม่มีสิทธิ์,
 *           404 ไม่พบ, 409 ขัดแย้ง (เช่นของหมด), 422 ผ่านรูปแบบแต่ผิดเงื่อนไข, 429 เรียกถี่เกิน, 500 ระบบ
 */
export declare class AppError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details?: unknown;
    constructor(status: number, code: string, message: string, details?: unknown);
}
export declare const errors: {
    badRequest: (message?: string, details?: unknown) => AppError;
    unauthorized: () => AppError;
    forbidden: () => AppError;
    featureOff: () => AppError;
    banned: () => AppError;
    notFound: (what?: string) => AppError;
    conflict: (code: string, message: string) => AppError;
    unprocessable: (code: string, message: string) => AppError;
    tooMany: (retryAfter: number) => AppError;
};
export declare function fromDbError(err: {
    message?: string;
    code?: string;
} | null): AppError | null;
/** โยน AppError ที่เหมาะสมจากผลของ supabase-js */
export declare function unwrap<T>(result: {
    data: T | null;
    error: {
        message: string;
        code?: string;
    } | null;
}, what?: string): T;
export declare function json(data: unknown, init?: ResponseInit & {
    meta?: unknown;
}): Response;
export declare function errorResponse(err: unknown): Response;
export declare const paginationSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export type Pagination = z.infer<typeof paginationSchema>;
export declare function rangeOf({ page, pageSize }: Pagination): [number, number];
export declare function pageMeta({ page, pageSize }: Pagination, total: number): {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
};
