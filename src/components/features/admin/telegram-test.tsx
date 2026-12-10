"use client";

import { Send } from "lucide-react";
import { useTransition } from "react";

import { testTelegram } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";

/**
 * ปุ่ม "ส่งข้อความทดสอบ" ใต้ฟอร์มตั้งค่า Telegram (/admin/settings/telegram)
 * → API POST /admin/telegram/test (shared/notify/telegram.ts) · ใช้ chat id ที่บันทึกแล้ว
 */
export default function TelegramTest() {
    const [pending, start] = useTransition();
    return (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-muted/50 p-4 text-sm">
            <span className="text-muted-foreground">บันทึก chat id ก่อน แล้วกดทดสอบว่าข้อความเข้ากลุ่ม/ช่องของร้าน</span>
            <Button
                size="sm"
                variant="soft"
                loading={pending}
                onClick={() =>
                    start(async () => {
                        toast.result(await testTelegram(), "ส่งข้อความทดสอบแล้ว ตรวจใน Telegram");
                    })
                }
            >
                {pending ? null : <Send aria-hidden="true" />} ส่งข้อความทดสอบ
            </Button>
        </div>
    );
}
