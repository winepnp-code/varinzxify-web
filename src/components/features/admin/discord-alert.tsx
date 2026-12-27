"use client";

import { Send, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { removeDiscordAlert, saveDiscordAlert, testDiscordAlert } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import type { DiscordAlertStatus } from "@/lib/api/endpoints";

/**
 * การ์ด "แจ้งเตือนเข้า Discord" บนหน้า /admin/settings/telegram (ใต้การ์ด Telegram)
 * วางลิงก์ Webhook ของห้อง → API ตรวจกับ Discord, เก็บเข้ารหัส และเปิดแจ้งเตือนให้
 * เรื่องที่จะแจ้งใช้สวิตช์ชุดเดียวกับ Telegram ในฟอร์มด้านล่าง
 * API: varinzxify-api/src/shared/notify/discord.ts (/admin/discord-alert)
 */
export default function DiscordAlert({ initial }: { initial: DiscordAlertStatus }) {
    const [status, setStatus] = useState(initial);
    const [url, setUrl] = useState("");
    const [pending, start] = useTransition();
    const [testing, startTest] = useTransition();
    const busy = pending || testing;

    const save = (input: { webhook_url?: string; enabled?: boolean }, done: string) =>
        start(async () => {
            const result = await saveDiscordAlert(input);
            if (result.ok) {
                setStatus(result.data);
                setUrl("");
            }
            toast.result(result, done);
        });

    return (
        <section className="mb-5 space-y-4 rounded-2xl border border-border bg-card p-5 text-sm">
            <div className="space-y-1">
                <h2 className="font-medium">แจ้งเตือนเข้า Discord</h2>
                <p className="text-muted-foreground">
                    {!status.configured
                        ? "ยังไม่ได้เชื่อมห้อง"
                        : `เชื่อมแล้ว${status.name ? ` (${status.name})` : ""} · ${status.enabled ? "เปิดแจ้งเตือนอยู่" : "ปิดแจ้งเตือนอยู่"}`}
                </p>
            </div>
            <form
                className="space-y-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    save({ webhook_url: url.trim() }, "เชื่อม Discord และเปิดแจ้งเตือนแล้ว");
                }}
            >
                <label htmlFor="discord-webhook" className="font-medium">
                    ลิงก์ Webhook ของห้อง
                </label>
                <p className="text-muted-foreground">
                    ใน Discord เปิดตั้งค่าห้อง เลือกการผสานรวม แล้วสร้างเว็บฮุคและคัดลอก URL มาวาง ควรใช้ห้องที่เห็นเฉพาะทีมงาน
                </p>
                <Input
                    id="discord-webhook"
                    type="password"
                    autoComplete="new-password"
                    spellCheck={false}
                    value={url}
                    disabled={busy || !status.canStore}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder={status.configured ? "วางลิงก์ใหม่เมื่อต้องการเปลี่ยนห้อง" : "https://discord.com/api/webhooks/…"}
                />
                {!status.canStore && (
                    <p className="text-muted-foreground">ตั้ง INVENTORY_ENCRYPTION_KEY ฝั่ง API ก่อนบันทึกลิงก์จากหน้านี้</p>
                )}
                <Button size="sm" type="submit" loading={pending} disabled={!status.canStore || !url.trim() || busy}>
                    ตรวจสอบและบันทึก
                </Button>
            </form>
            {status.configured && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button
                        size="sm"
                        variant="soft"
                        loading={testing}
                        disabled={busy}
                        onClick={() =>
                            startTest(async () => {
                                toast.result(await testDiscordAlert(), "ส่งข้อความทดสอบแล้ว ตรวจใน Discord");
                            })
                        }
                    >
                        <Send aria-hidden="true" /> ทดสอบ Discord
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                            save({ enabled: !status.enabled }, status.enabled ? "ปิดแจ้งเตือน Discord แล้ว" : "เปิดแจ้งเตือน Discord แล้ว")
                        }
                    >
                        {status.enabled ? "ปิดแจ้งเตือน" : "เปิดแจ้งเตือน"}
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={async () => {
                            const ok = await confirm({
                                title: "ลบการเชื่อม Discord?",
                                description: "ร้านจะไม่ได้รับแจ้งเตือนใน Discord จนกว่าจะใส่ลิงก์ใหม่",
                                danger: true,
                            });
                            if (!ok) return;
                            start(async () => {
                                const result = await removeDiscordAlert();
                                if (result.ok) setStatus(result.data);
                                toast.result(result, "ลบการเชื่อม Discord แล้ว");
                            });
                        }}
                    >
                        <Trash2 aria-hidden="true" /> ลบลิงก์
                    </Button>
                </div>
            )}
        </section>
    );
}
