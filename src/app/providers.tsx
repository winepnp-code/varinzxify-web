"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";

export function Providers({ children }: { children: ReactNode }) {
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
            {/* เคารพการตั้งค่า "ลดการเคลื่อนไหว" ของผู้ใช้ */}
            <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 260, damping: 30 }}>
                {children}
            </MotionConfig>
        </QueryClientProvider>
    );
}
