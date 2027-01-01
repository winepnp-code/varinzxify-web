"use client";

import { usePathname } from "next/navigation";

import { sitePath } from "./guest-page";

/**
 * ใช้แทน usePathname ทุกที่: หน้าชุดผู้เยี่ยมชมเรนเดอร์ที่ /guest/1/... (lib/guest-page.ts)
 * ต้องแปลงกลับเป็นที่อยู่จริง ไม่งั้นเมนูที่เลือกอยู่ไม่ตรงกับเบราว์เซอร์ และ React วาดใหม่ทั้งหน้า
 */
export const useSitePath = () => sitePath(usePathname() ?? "/");
