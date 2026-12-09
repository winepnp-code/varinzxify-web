"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { isSupabaseConfigured } from "@/lib/env";

/** หลังบ้าน: โหมดตัวอย่าง (ยังไม่ต่อฐานข้อมูล) หน้าที่ต้องดึงข้อมูลจาก API จะขึ้นข้อความนี้แทนหน้า error */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        if (isSupabaseConfigured) console.error(error.digest ?? error.message);
    }, [error]);

    if (!isSupabaseConfigured) {
        return <EmptyState title="โหมดตัวอย่าง" hint="หน้านี้แสดงข้อมูลจริงจากฐานข้อมูล ตั้งค่า Supabase ก่อนจึงจะใช้งานได้" />;
    }
    return (
        <ErrorState hint={`กรุณาลองใหม่อีกครั้ง${error.digest ? ` (รหัสอ้างอิง ${error.digest})` : ""}`}>
            <Button onClick={reset}>ลองอีกครั้ง</Button>
        </ErrorState>
    );
}
