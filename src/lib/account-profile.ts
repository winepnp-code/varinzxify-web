import "server-only";

import { cache } from "react";

import { hasAccessToken } from "@/lib/api/client";
import { accountApi } from "@/lib/api/endpoints";

// หน้าร้านและหน้าบัญชีใช้โปรไฟล์คำขอเดียวกัน
export const getAccountProfile = cache(() => accountApi.profile());

// ยอดเงินของคนที่ล็อกอิน คำขอเดียวใช้ทั้งหัวเว็บและหน้าสินค้า/เติมเกม · ยังไม่ล็อกอินหรือโหลดไม่ได้ = null
// ไม่รอ /me ก่อน: API ตรวจ token เองอยู่แล้ว จึงเริ่มพร้อมกันได้
export const getBalance = cache(async (): Promise<number | null> => {
    if (!(await hasAccessToken())) return null;
    return accountApi.wallet().then(
        (wallet) => wallet.balance_satang,
        () => null,
    );
});
