import { Search } from "lucide-react";
import type { Metadata } from "next";

import { LicenseCheck } from "@/components/features/fonts/license-check";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { fontApi } from "@/lib/api/endpoints";

export const metadata: Metadata = { title: "ตรวจสอบใบอนุญาตฟอนต์", alternates: { canonical: "/fonts/verify" } };

/**
 * ตรวจใบอนุญาตด้วยเลขที่ (VZF-ปปปป-NNNNNN) — ให้ลูกค้าของลูกค้า/ผู้ว่าจ้างเช็กว่าใช้ฟอนต์ถูกลิขสิทธิ์
 * ฟอร์มแบบ GET (?no=) ทำงานได้แม้ปิด JavaScript → API GET /fonts/verify?no= (จำกัดจำนวนครั้งต่อ IP)
 * เปิดได้เสมอแม้ปิดช่องทางขายฟอนต์ (ใบที่ออกไปแล้วยังต้องตรวจได้)
 */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ no?: string | string[] }> }) {
    const raw = (await searchParams).no;
    const no = typeof raw === "string" ? raw.trim().slice(0, 40) : "";
    let result = undefined as Awaited<ReturnType<typeof fontApi.verifyNo>> | null | undefined;
    let limited = false;
    if (no) {
        try {
            result = await fontApi.verifyNo(no);
        } catch (err) {
            if (!(err instanceof ApiError)) throw err;
            if (err.status === 429) limited = true;
            else result = null;
        }
    }
    return (
        <div className="container-page flex max-w-2xl flex-col gap-6 pb-14 pt-10">
            <header className="space-y-1">
                <p className="text-sm font-medium text-primary">License Check</p>
                <h1 className="text-3xl">ตรวจสอบใบอนุญาตฟอนต์</h1>
                <p className="text-sm text-muted-foreground">
                    กรอกเลขที่ใบอนุญาตที่อยู่ท้ายใบรับรอง หรือสแกน QR บนใบรับรองเพื่อเปิดหน้านี้โดยตรง
                </p>
            </header>
            <form className="flex gap-2" action="/fonts/verify">
                <label htmlFor="license-no" className="sr-only">
                    เลขที่ใบอนุญาต
                </label>
                <input
                    id="license-no"
                    name="no"
                    defaultValue={no}
                    required
                    placeholder="VZF-2027-000123"
                    pattern="[Vv][Zz][Ff]-\d{4}-\d{6,}"
                    className="h-12 w-full rounded-2xl border-[3px] border-foreground bg-card px-4 font-mono uppercase outline-none focus:ring-2 focus:ring-primary"
                />
                <Button type="submit" size="lg" variant="dark">
                    <Search aria-hidden="true" />
                    ตรวจสอบ
                </Button>
            </form>
            {limited ? (
                <p className="rounded-xl bg-muted p-4 text-sm">ตรวจถี่เกินไป กรุณารอสักครู่แล้วลองใหม่</p>
            ) : (
                result !== undefined && <LicenseCheck result={result} />
            )}
        </div>
    );
}
