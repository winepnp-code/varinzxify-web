import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { ApiError, CART_COOKIE, hasAccessToken } from "@/lib/api/client";
import { shopApi } from "@/lib/api/endpoints";

/** มีอะไรของคนนี้ให้โหลดไหม (เข้าระบบ หรือมีคุกกี้ตะกร้า) · อ่านจากคุกกี้เท่านั้น ไม่ต้องรอ API */
export const hasOwner = cache(async () => (await hasAccessToken()) || (await cookies()).has(CART_COOKIE));

// ตะกร้าคำขอเดียวใช้ทั้งหัวเว็บ หน้าตะกร้า และหน้าชำระเงิน · ไม่รอ /me ก่อน (API ตรวจ token เอง)
export const getCart = cache(async () => {
    if (!(await hasOwner())) return null;
    try {
        return await shopApi.cart();
    } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null; // เซสชันหมดอายุ = ยังไม่มีตะกร้า
        throw err;
    }
});
