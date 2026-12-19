"use client";

import { Check, KeyRound, Search, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
    chooseTelegramChat,
    findTelegramChats,
    removeTelegramToken,
    testTelegram,
    updateTelegramToken,
} from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import type { TelegramStatus } from "@/lib/api/endpoints";

/**
 * การ์ด "เชื่อมบอต Telegram" บนหน้า /admin/settings/telegram (เหนือฟอร์มสวิตช์แจ้งเตือน)
 * ทำให้ร้านเช่าตั้งค่าเองได้ครบ 3 ขั้น ไม่ต้องหา Chat ID เอง:
 *   1) ใส่ Bot Token → PUT /admin/telegram/token (ตรวจกับ Telegram + เก็บเข้ารหัส) · ลบได้ DELETE
 *   2) ค้นหาห้อง → GET /admin/telegram/chats · กด "ใช้ห้องนี้" → POST /admin/telegram/chat (ส่งข้อความยืนยัน + บันทึก + เปิดแจ้งเตือน)
 *   3) ส่งข้อความทดสอบ → POST /admin/telegram/test
 * API: varinzxify-api/src/modules/premium/premium.controller.ts → shared/notify/telegram.ts
 */
type Chat = { id: string; title: string; type: string };

const CHAT_TYPES: Record<string, string> = {
    group: "กลุ่ม",
    supergroup: "กลุ่ม",
    channel: "ช่อง",
    private: "แชตส่วนตัว",
};

export default function TelegramTest({
    initial,
    chatId,
    enabled,
}: {
    initial: TelegramStatus;
    chatId: string;
    enabled: boolean;
}) {
    const router = useRouter();
    const [status, setStatus] = useState(initial);
    const [token, setToken] = useState("");
    const [chats, setChats] = useState<Chat[] | null>(null);
    const [pending, start] = useTransition();
    const [searching, startSearch] = useTransition();
    const [choosing, setChoosing] = useState<string | null>(null);
    const [testing, startTest] = useTransition();
    const hasBot = status.source !== "none";
    const busy = pending || searching || testing || choosing !== null;

    return (
        <section className="mb-5 space-y-5 rounded-2xl border border-border bg-card p-5 text-sm">
            <div className="space-y-1">
                <h2 className="flex items-center gap-2 font-medium">
                    <KeyRound className="size-4 text-primary" aria-hidden="true" /> เชื่อมบอต Telegram
                </h2>
                <p className="text-muted-foreground">
                    {status.source === "admin"
                        ? `เชื่อมกับบอต${status.bot ? ` @${status.bot}` : ""} แล้ว (เก็บโทเคนแบบเข้ารหัส)`
                        : status.source === "environment"
                          ? "ใช้บอตของเซิร์ฟเวอร์อยู่ ใส่โทเคนบอตของร้านเองได้ในขั้นที่ 1"
                          : "ยังไม่ได้เชื่อมบอต"}
                    {" · "}
                    {chatId ? `ส่งเข้าห้อง ${chatId}${enabled ? "" : " (ปิดแจ้งเตือนอยู่)"}` : "ยังไม่ได้เลือกห้อง"}
                </p>
            </div>

            {/* ขั้นที่ 1: โทเคนบอต */}
            <form
                className="space-y-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    start(async () => {
                        const result = await updateTelegramToken(token);
                        if (result.ok) {
                            setToken("");
                            setStatus(result.data);
                            setChats(null);
                        }
                        toast.result(result, "ตรวจสอบบอตและบันทึกโทเคนแล้ว");
                    });
                }}
            >
                <label htmlFor="telegram-bot-token" className="font-medium">
                    1. Bot Token
                </label>
                <p className="text-muted-foreground">
                    สร้างบอตที่ @BotFather (พิมพ์ /newbot) แล้วคัดลอกโทเคนมาวาง เช่น 123456789:AAH…
                </p>
                <Input
                    id="telegram-bot-token"
                    type="password"
                    autoComplete="new-password"
                    spellCheck={false}
                    maxLength={160}
                    value={token}
                    disabled={pending || !status.canStore}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder={status.source === "admin" ? "กรอกโทเคนใหม่เมื่อต้องการเปลี่ยนบอต" : "วางโทเคนจาก BotFather"}
                />
                <div className="flex flex-wrap gap-2">
                    <Button size="sm" type="submit" loading={pending} disabled={!status.canStore || !token.trim() || busy}>
                        ตรวจสอบและบันทึกโทเคน
                    </Button>
                    {status.source === "admin" && (
                        <Button
                            size="sm"
                            type="button"
                            variant="ghost"
                            disabled={busy}
                            onClick={async () => {
                                const ok = await confirm({
                                    title: "ลบโทเคนบอตของร้าน?",
                                    description: "แจ้งเตือนจะหยุดส่งจนกว่าจะใส่โทเคนใหม่ (หรือกลับไปใช้บอตของเซิร์ฟเวอร์ถ้ามี)",
                                    danger: true,
                                });
                                if (!ok) return;
                                start(async () => {
                                    const result = await removeTelegramToken();
                                    if (result.ok) {
                                        setStatus(result.data);
                                        setChats(null);
                                    }
                                    toast.result(result, "ลบโทเคนแล้ว");
                                });
                            }}
                        >
                            <Trash2 aria-hidden="true" /> ลบโทเคน
                        </Button>
                    )}
                </div>
                {!status.canStore && (
                    <p className="text-muted-foreground">ตั้ง INVENTORY_ENCRYPTION_KEY ฝั่ง API เพื่อเปิดการบันทึกโทเคนจากหน้านี้</p>
                )}
            </form>

            {/* ขั้นที่ 2: เลือกห้องที่รับแจ้งเตือน */}
            <div className="space-y-2 border-t border-border pt-4">
                <p className="font-medium">2. เลือกห้องที่รับแจ้งเตือน</p>
                <p className="text-muted-foreground">
                    เพิ่มบอตเข้ากลุ่ม แล้วพิมพ์{" "}
                    <code className="rounded bg-muted px-1">/start{status.bot ? `@${status.bot}` : "@ชื่อบอต"}</code>{" "}
                    ในกลุ่ม 1 ครั้ง (หรือทักบอตในแชตส่วนตัว) จากนั้นกดค้นหา
                </p>
                <Button
                    type="button"
                    size="sm"
                    variant="soft"
                    loading={searching}
                    disabled={!hasBot || busy}
                    onClick={() =>
                        startSearch(async () => {
                            const result = await findTelegramChats();
                            if (result.ok) {
                                setChats(result.data);
                                if (result.data.length === 0)
                                    toast.info("ยังไม่พบห้อง ลองพิมพ์ /start ในกลุ่มอีกครั้งแล้วค้นหาใหม่");
                            } else toast.error(result.message);
                        })
                    }
                >
                    <Search aria-hidden="true" /> ค้นหาห้อง
                </Button>
                {chats && chats.length > 0 && (
                    <ul className="divide-y divide-border rounded-xl border border-border">
                        {chats.map((chat) => (
                            <li key={chat.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                                <span className="min-w-0">
                                    <span className="font-medium break-words">{chat.title}</span>
                                    <span className="ml-2 text-muted-foreground">
                                        {CHAT_TYPES[chat.type] ?? chat.type} · {chat.id}
                                    </span>
                                </span>
                                {chat.id === chatId && enabled ? (
                                    <span className="flex items-center gap-1 text-success">
                                        <Check className="size-4" aria-hidden="true" /> ใช้อยู่
                                    </span>
                                ) : (
                                    <Button
                                        type="button"
                                        size="sm"
                                        loading={choosing === chat.id}
                                        disabled={busy}
                                        onClick={async () => {
                                            setChoosing(chat.id);
                                            const result = await chooseTelegramChat(chat.id);
                                            setChoosing(null);
                                            toast.result(result, `เชื่อมห้อง "${chat.title}" แล้ว ดูข้อความยืนยันใน Telegram`);
                                            if (result.ok) router.refresh();
                                        }}
                                    >
                                        ใช้ห้องนี้
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* ขั้นที่ 3: ทดสอบ */}
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <span className="font-medium">3. ทดสอบ</span>
                <Button
                    type="button"
                    size="sm"
                    variant="soft"
                    loading={testing}
                    disabled={!hasBot || !chatId || busy}
                    onClick={() =>
                        startTest(async () => {
                            toast.result(await testTelegram(), "ส่งข้อความทดสอบแล้ว ตรวจใน Telegram");
                        })
                    }
                >
                    <Send aria-hidden="true" /> ส่งข้อความทดสอบ
                </Button>
                <span className="text-muted-foreground">เลือกเรื่องที่จะแจ้งได้ในฟอร์มด้านล่าง</span>
            </div>
        </section>
    );
}
