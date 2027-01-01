"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, Suspense, useEffect, useState } from "react";

import GuideTour from "@/components/features/help/guide-tour";
import { RouteProgress } from "@/components/layout/route-progress";
import { ConfirmHost, Toaster, TooltipProvider } from "@/components/ui/overlay";
import { UiProvider } from "@/components/ui/ui-provider";
import type { UiSettings } from "@/lib/ui-settings";

/**
 * ตัวครอบทั้งเว็บ (เรียกจาก app/layout.tsx)
 * - React Query: ดึงข้อมูลฝั่งเบราว์เซอร์
 * - UiProvider: ค่าหน้าตา & การเคลื่อนไหวจากหลังบ้าน
 * - แอนิเมชัน motion ตั้งค่าใน components/ui/overlay/toast-cards.tsx (โหลดทีหลัง ไม่ถ่วงการเปิดหน้า)
 */
export function Providers({ children, ui }: { children: ReactNode; ui: UiSettings }) {
    const [client] = useState(
        () =>
            new QueryClient({
                defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
            }),
    );

    useEffect(() => {
        // PWA: ลงทะเบียน service worker เฉพาะ production
        if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
            navigator.serviceWorker.register("/sw.js").catch(() => undefined);
        }
    }, []);

    return (
        <QueryClientProvider client={client}>
            <UiProvider value={ui}>
                <TooltipProvider>
                    {/* แถบโหลดเปลี่ยนหน้า: ใช้ useSearchParams จึงต้องอยู่ใน Suspense (ไม่ให้ทั้งหน้ากลายเป็นโหลดฝั่งเบราว์เซอร์) */}
                    <Suspense fallback={null}>
                        <RouteProgress />
                    </Suspense>
                    {children}
                    {/* ตัวแสดง toast() และ confirm() ทั้งเว็บ (ดู components/ui/overlay) */}
                    <Toaster />
                    <ConfirmHost />
                    {/* ชั้น "พาไปดู" ของคู่มือ ไฮไลต์ปุ่มจริง (components/features/help/guide-tour.tsx) */}
                    <GuideTour />
                </TooltipProvider>
            </UiProvider>
        </QueryClientProvider>
    );
}
