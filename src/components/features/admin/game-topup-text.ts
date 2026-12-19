import type { WepayTab } from "@/lib/api/endpoints";

/**
 * ข้อความของแต่ละแท็บ wePAY (เกม / มือถือ / บัตร) — ไฟล์ธรรมดา (ไม่ใช่ "use client")
 * ใช้ได้ทั้งหน้า server (app/admin/game-topup/page.tsx) และ client (game-topup-catalog.tsx)
 * (เดิมอยู่ในไฟล์ client → หน้า server import แล้วได้ undefined → หน้าพังตอนโหลดรายชื่อจาก wePAY ไม่ได้)
 */
export const TAB_TEXT: Record<WepayTab, { noun: string; store: string; search: string }> = {
    gtopup: { noun: "เกม", store: "/games", search: "ชื่อหรือรหัส เช่น ROV" },
    mtopup: { noun: "ค่ายมือถือ", store: "/mobile", search: "เช่น TRMV, 12CALL, AOP" },
    cashcard: { noun: "บัตร", store: "/cards", search: "เช่น TMN, STEAM" },
    billpay: { noun: "บิล", store: "/bills", search: "เช่น MEA, PEA, TTTI" },
};
