"use client";

import { createContext, type ReactNode, useContext } from "react";

import { DEFAULT_UI, type UiSettings } from "@/lib/ui-settings";

/**
 * กล่องเก็บค่า "หน้าตา & การเคลื่อนไหว" ให้คอมโพเนนต์ฝั่งเบราว์เซอร์อ่านได้ทุกที่
 * ที่มาของค่า: layout.tsx (อ่าน getSettings().ui จาก API) → <UiProvider value=...>
 * คนใช้: <Loader> (เลือกแบบตัวโหลด), <Toaster> (ตำแหน่ง/เวลา), <RouteProgress>, Modal/Sheet (เบลอฉากหลัง)
 */
const UiContext = createContext<UiSettings>(DEFAULT_UI);

export function UiProvider({ value, children }: { value: UiSettings; children: ReactNode }) {
    return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

/** อ่านค่าตั้ง UI ปัจจุบัน (ถ้าไม่มี Provider ครอบ จะได้ค่าเริ่มต้น) */
export function useUi(): UiSettings {
    return useContext(UiContext);
}
