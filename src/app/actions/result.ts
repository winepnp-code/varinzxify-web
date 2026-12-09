import { z } from "zod";

import { ApiError } from "@/lib/api/client";

/** ผลลัพธ์มาตรฐานของ Server Action — ไม่ส่งรายละเอียดภายในระบบกลับไปหน้าเว็บ */
export type ActionResult<T = undefined> =
    | { ok: true; data: T }
    | { ok: false; code: string; message: string; fieldErrors?: Record<string, string[] | undefined> };

/**
 * Runs an action that calls the API and turns API errors into ActionResult.
 * Rate limits and permission checks happen in the API; this only translates the answer.
 */
export async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
    try {
        return { ok: true, data: await fn() };
    } catch (err) {
        if (err instanceof ApiError) {
            if (err.code === "validation_failed" && err.details && typeof err.details === "object") {
                return {
                    ok: false,
                    code: err.code,
                    message: "กรุณาตรวจสอบข้อมูลอีกครั้ง",
                    fieldErrors: err.details as Record<string, string[] | undefined>,
                };
            }
            if (err.status >= 500) console.error("[action] api error", err.status, err.code);
            return { ok: false, code: err.code, message: err.message };
        }
        if (err instanceof z.ZodError) {
            return {
                ok: false,
                code: "validation_failed",
                message: "กรุณาตรวจสอบข้อมูลอีกครั้ง",
                fieldErrors: z.flattenError(err).fieldErrors as Record<string, string[] | undefined>,
            };
        }
        // redirect()/notFound() ของ Next ต้องโยนต่อ
        if (
            err &&
            typeof err === "object" &&
            "digest" in err &&
            String((err as { digest: unknown }).digest).startsWith("NEXT_")
        )
            throw err;
        console.error("[action] failed", err);
        return { ok: false, code: "internal_error", message: "ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง" };
    }
}
