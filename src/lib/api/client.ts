import "server-only";

import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";

import { isPublicCatalog } from "@/lib/api/public-catalog";
import { isLocalSupabase } from "@/lib/env";
import { FRESH_COOKIE } from "@/lib/supabase/cookie-options";
import { createClient } from "@/lib/supabase/server";

/**
 * The storefront's only way to reach business logic and data: HTTP calls to varinzxify-api (/api/v1).
 * Runs on the web server (Server Components, Server Actions, route handlers), never in the browser,
 * so the user's access token and the internal key stay server-side.
 */

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/+$/, "");
export const CART_COOKIE = "vzx_cart";

export interface PageMeta {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}

/** Error returned by the API: { error: { code, message, details? } } */
export class ApiError extends Error {
    constructor(
        readonly status: number,
        readonly code: string,
        message: string,
        readonly details?: unknown,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

export type Query = Record<string, string | number | boolean | null | undefined>;

interface RequestOptions {
    query?: Query;
    body?: unknown;
    /** Send body as text/csv instead of JSON */
    csv?: boolean;
    /** Use this access token instead of the one in the session cookie (e.g. right after sign-in) */
    accessToken?: string;
}

/** Supabase access token of the signed-in user (from the session cookie), once per request */
const accessToken = cache(async (): Promise<string | null> => {
    const supabase = await createClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
});

// getActor ใช้ข้าม /me ของผู้เยี่ยมชมเท่านั้น เมื่อมี token ต้องให้ API ตรวจสิทธิ์ตามเดิม
export async function hasAccessToken() {
    return Boolean(await accessToken());
}

async function buildHeaders(options: RequestOptions, publicCatalog: boolean): Promise<Headers> {
    const [store, incoming] = await Promise.all([cookies(), headers()]);
    // ทีมงานที่เพิ่งเปิดหลังบ้าน (proxy.ts ตั้งคุกกี้นี้) แนบ token ตามเดิม = เห็นสินค้าที่เพิ่งแก้ทันที ไม่ติดแคช
    const shared = publicCatalog && !store.has(FRESH_COOKIE);
    const token = shared ? null : (options.accessToken ?? (await accessToken()));
    const h = new Headers({ Accept: "application/json" });
    if (token) h.set("Authorization", `Bearer ${token}`);
    const cart = store.get(CART_COOKIE)?.value;
    if (cart && !shared) h.set("X-Cart-Token", cart);
    // Lets the API rate-limit the real shopper rather than this server (trusted only with the shared key)
    const internalKey = process.env.INTERNAL_API_KEY;
    if (internalKey) {
        h.set("X-Internal-Key", internalKey);
        const ip = incoming.get("x-real-ip") ?? incoming.get("x-forwarded-for")?.split(",")[0]?.trim();
        if (ip) h.set("X-Client-Ip", ip);
    }
    if (options.body !== undefined) h.set("Content-Type", options.csv ? "text/csv; charset=utf-8" : "application/json");
    return h;
}

function url(path: string, query?: Query): string {
    const u = new URL(`${API_URL}/api/v1${path}`);
    for (const [k, v] of Object.entries(query ?? {})) {
        if (v !== undefined && v !== null && v !== "") u.searchParams.set(k, String(v));
    }
    return u.toString();
}

// อนุญาตเฉพาะข้อมูลสาธารณะจาก settings.controller ที่ไม่ขึ้นกับผู้ใช้ → แคชที่หน้าเว็บ 30 วินาที (ชั้นเดียว)
// หลังบ้านเรียก revalidatePath("/", "layout") เมื่อบันทึก = ล้างทันที (API ไม่ให้ CDN แคชเส้นเหล่านี้แล้ว จึงได้ค่าใหม่จริง)
// ส่วนฐานจำลองอ่านค่าล่าสุดตรงจาก API
const publicSettings = new Set(["/storefront/settings", "/storefront/sections", "/storefront/content"]);

/** Raw fetch to the API (for non-JSON responses such as CSV). Throws ApiError on failure. */
export async function apiFetch(method: string, path: string, options: RequestOptions = {}): Promise<Response> {
    // สร้าง headers (อ่าน cookies/session) "นอก" try เสมอ
    // เพราะ Next.js ใช้ error พิเศษจาก cookies() บอกว่าหน้านี้ต้องเรนเดอร์สด (dynamic)
    // ถ้าไปจับไว้ใน catch ด้านล่าง จะกลายเป็น "เชื่อมต่อระบบหลังบ้านไม่ได้" และทำให้ build พัง
    const shared = method === "GET" && publicSettings.has(path) && !isLocalSupabase;
    // รอคำขอจริงก่อนดึงค่าร้าน เรายังไม่ต้องติดต่อ API ตอน build
    if (shared) await connection();
    const requestHeaders = shared ? new Headers({ Accept: "application/json" }) : await buildHeaders(options, isPublicCatalog(method, path));
    let res: Response;
    try {
        // ยิงไปที่ varinzxify-api (/api/v1/...)
        res = await fetch(url(path, options.query), {
            method,
            headers: requestHeaders,
            body:
                options.body === undefined
                    ? undefined
                    : options.csv
                      ? String(options.body)
                      : JSON.stringify(options.body),
            ...(shared ? { next: { revalidate: 30 } } : { cache: "no-store" as const }),
        });
    } catch (err) {
        throw new ApiError(503, "api_unreachable", "เชื่อมต่อระบบหลังบ้านไม่ได้ กรุณาลองใหม่อีกครั้ง", { cause: String(err) });
    }
    if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
            error?: { code?: string; message?: string; details?: unknown };
        } | null;
        throw new ApiError(
            res.status,
            payload?.error?.code ?? "http_error",
            payload?.error?.message ?? "ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง",
            payload?.error?.details,
        );
    }
    return res;
}

async function call<T>(method: string, path: string, options?: RequestOptions): Promise<{ data: T; meta?: PageMeta }> {
    const res = await apiFetch(method, path, options);
    if (res.status === 204) return { data: undefined as T };
    return (await res.json()) as { data: T; meta?: PageMeta };
}

export const api = {
    get: async <T>(path: string, query?: Query) => (await call<T>("GET", path, { query })).data,
    post: async <T>(path: string, body: unknown = {}, query?: Query) =>
        (await call<T>("POST", path, { body, query })).data,
    put: async <T>(path: string, body: unknown = {}) => (await call<T>("PUT", path, { body })).data,
    patch: async <T>(path: string, body: unknown = {}) => (await call<T>("PATCH", path, { body })).data,
    delete: async <T = void>(path: string) => (await call<T>("DELETE", path)).data,
    postCsv: async <T>(path: string, csv: string, query?: Query) =>
        (await call<T>("POST", path, { body: csv, csv: true, query })).data,
    /** List endpoint: { data: items[], meta } → { items, meta } */
    page: async <T>(path: string, query?: Query) => {
        const { data, meta } = await call<T[]>("GET", path, { query });
        return { items: data, meta: meta ?? { page: 1, pageSize: data.length, total: data.length, totalPages: 1 } };
    },
};

/** Encode one path segment (ids, slugs, keys coming from URLs or forms) */
export const seg = (v: string) => encodeURIComponent(v);
