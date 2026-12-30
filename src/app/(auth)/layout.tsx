import Link from "next/link";
import type { ReactNode } from "react";

import { getSettings } from "@/lib/data";

/** กรอบหน้าเข้าสู่ระบบ/สมัคร · ชื่อร้านจาก ตั้งค่า → ข้อมูลร้าน */
export default async function AuthLayout({ children }: { children: ReactNode }) {
    const { store } = await getSettings();
    return (
        <main
            id="main"
            className="grid min-h-dvh place-items-center bg-gradient-to-b from-pastel-pink/60 to-background px-4 py-4 sm:py-6"
        >
            <div className="w-full max-w-md">
                <Link href="/" className="mb-3 block text-center font-display text-2xl font-semibold">
                    {store.name}
                </Link>
                <div className="rounded-[1.75rem] border border-border bg-card p-5 shadow-[0_10px_40px_rgb(63_42_55/0.06)] sm:p-6">
                    {children}
                </div>
            </div>
        </main>
    );
}
