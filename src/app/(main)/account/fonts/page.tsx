import type { Metadata } from "next";
import Link from "next/link";

import { MyFonts } from "@/components/features/fonts/my-fonts";
import { EmptyState } from "@/components/ui/states";
import { fontApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "คลังฟอนต์ของฉัน", robots: { index: false } };

/**
 * คลังฟอนต์ (บัญชีลูกค้า): ใบอนุญาตทุกใบ + โหลดไฟล์ + ใบรับรอง PDF + หน้าตรวจสอบ
 * ข้อมูล API GET /fonts/licenses (varinzxify-api/src/modules/fonts) ซึ่งออกใบที่ค้างให้ก่อนส่งกลับ
 */
export default async function MyFontsPage() {
    await requireChannel("fonts");
    await requireActor("/account/fonts");
    const licenses = await fontApi.licenses();
    return (
        <div className="space-y-6">
            <header className="space-y-1">
                <p className="text-sm font-medium text-primary">My Fonts</p>
                <h1 className="text-3xl">คลังฟอนต์ของฉัน</h1>
                <p className="text-sm text-muted-foreground">
                    โหลดไฟล์ได้ทุกเมื่อ (ลิงก์ใหม่ทุกครั้งที่กด) · ใบรับรองมีเลขที่และ QR ให้ผู้ว่าจ้างตรวจสอบได้ ·{" "}
                    <Link href="/fonts/license" className="text-primary hover:underline">
                        เงื่อนไขแต่ละประเภทสิทธิ์
                    </Link>
                </p>
            </header>
            {licenses.length ? (
                <MyFonts licenses={licenses} />
            ) : (
                <EmptyState
                    title="ยังไม่มีฟอนต์ในคลัง"
                    hint="ซื้อฟอนต์แล้วใบอนุญาตและไฟล์จะมาอยู่ที่นี่อัตโนมัติหลังชำระเงิน"
                    action={{ href: "/fonts", label: "ไปที่ร้านฟอนต์" }}
                />
            )}
        </div>
    );
}
