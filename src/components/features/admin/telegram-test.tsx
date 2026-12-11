"use client";

import { KeyRound, Send } from "lucide-react";
import { useState, useTransition } from "react";

import { testTelegram, updateTelegramToken } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";

/**
 * ปุ่ม "ส่งข้อความทดสอบ" ใต้ฟอร์มตั้งค่า Telegram (/admin/settings/telegram)
 * → API POST /admin/telegram/test (shared/notify/telegram.ts) · ใช้ chat id ที่บันทึกแล้ว
 */
type Status = { source: "admin" | "environment" | "none"; canStore: boolean };

export default function TelegramTest({ initial }: { initial: Status }) {
    const [status, setStatus] = useState(initial);
    const [token, setToken] = useState("");
    const [pending, start] = useTransition();
    const [testing, startTest] = useTransition();
    return (
        <section className="mb-5 space-y-4 rounded-2xl border border-border bg-card p-5 text-sm">
            <h2 className="flex items-center gap-2 font-medium">
                <KeyRound className="size-4 text-primary" aria-hidden="true" /> เชื่อมบอต Telegram
            </h2>
            <p className="text-muted-foreground">
                {status.source === "admin"
                    ? "บันทึกโทเคนแบบเข้ารหัสแล้ว"
                    : status.source === "environment"
                      ? "ใช้โทเคนจากเซิร์ฟเวอร์อยู่"
                      : "ยังไม่ได้ตั้งค่าโทเคน"}
            </p>
            <form
                className="space-y-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    start(async () => {
                        const result = await updateTelegramToken(token);
                        if (result.ok) {
                            setToken("");
                            setStatus(result.data);
                        }
                        toast.result(result, "ตรวจสอบบอตและบันทึกโทเคนแล้ว");
                    });
                }}
            >
                <label htmlFor="telegram-bot-token" className="font-medium">
                    Telegram Bot Token
                </label>
                <Input
                    id="telegram-bot-token"
                    type="password"
                    autoComplete="new-password"
                    spellCheck={false}
                    maxLength={160}
                    value={token}
                    disabled={pending || !status.canStore}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder={status.source === "none" ? "วางโทเคนใหม่จาก BotFather" : "กรอกโทเคนใหม่เมื่อต้องการเปลี่ยน"}
                />
                <Button
                    size="sm"
                    type="submit"
                    loading={pending}
                    disabled={!status.canStore || !token.trim() || testing}
                >
                    ตรวจสอบและบันทึกโทเคน
                </Button>
            </form>
            {!status.canStore && (
                <p className="text-muted-foreground">ตั้ง INVENTORY_ENCRYPTION_KEY ฝั่ง API เพื่อเปิดการบันทึกโทเคนจากหน้านี้</p>
            )}
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
                <span className="text-muted-foreground">บันทึก Chat ID ในฟอร์มด้านล่างก่อนส่งทดสอบ</span>
                <Button
                    type="button"
                    size="sm"
                    variant="soft"
                    loading={testing}
                    disabled={pending || status.source === "none"}
                    onClick={() =>
                        startTest(async () => {
                            toast.result(await testTelegram(), "ส่งข้อความทดสอบแล้ว ตรวจใน Telegram");
                        })
                    }
                >
                    <Send aria-hidden="true" /> ส่งข้อความทดสอบ
                </Button>
            </div>
        </section>
    );
}
