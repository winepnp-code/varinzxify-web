import type { Metadata } from "next";
import Link from "next/link";

import { LicenseCheck } from "@/components/features/fonts/license-check";
import { ApiError } from "@/lib/api/client";
import { fontApi } from "@/lib/api/endpoints";

// ลิงก์จาก QR เป็นรหัสลับต่อใบ → ไม่ให้เครื่องมือค้นหาเก็บ
export const metadata: Metadata = { title: "ตรวจสอบใบอนุญาตฟอนต์", robots: { index: false, follow: false } };

/** หน้าที่ QR บนใบรับรองพามา (/fonts/verify/<token>) → API GET /fonts/verify/:token */
export default async function VerifyTokenPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    let result: Awaited<ReturnType<typeof fontApi.verifyToken>> | null = null;
    let limited = false;
    try {
        result = await fontApi.verifyToken(token);
    } catch (err) {
        if (!(err instanceof ApiError)) throw err;
        limited = err.status === 429;
    }
    return (
        <div className="container-page flex max-w-2xl flex-col gap-6 pb-14 pt-10">
            <header className="space-y-1">
                <p className="text-sm font-medium text-primary">License Check</p>
                <h1 className="text-3xl">ผลตรวจสอบใบอนุญาตฟอนต์</h1>
            </header>
            {limited ? (
                <p className="rounded-xl bg-muted p-4 text-sm">ตรวจถี่เกินไป กรุณารอสักครู่แล้วลองใหม่</p>
            ) : (
                <LicenseCheck result={result} />
            )}
            <Link href="/fonts/verify" className="text-sm text-primary hover:underline">
                ตรวจด้วยเลขที่ใบอนุญาต
            </Link>
        </div>
    );
}
