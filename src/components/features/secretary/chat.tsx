"use client";

import { Send, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { askSecretary } from "@/app/actions/secretary";
import { Button } from "@/components/ui/button";
import type { SecretaryReply } from "@/lib/secretary";

import { PersonalMascot, useSecretaryAvatar } from "./personal-mascot";
import SalesSummary from "./sales-summary";

const shortcuts = [
    ["sales", "ยอดขายวันนี้", "สรุปยอดขายวันนี้"],
    ["orders", "เช็กออเดอร์", "เช็กออเดอร์ที่ยังรอส่ง"],
    ["stock", "สต็อกใกล้หมด", "สินค้าไหนหมดหรือสต็อกใกล้หมด"],
] as const;
const destinations = {
    orders: ["/admin/orders", "เปิดคำสั่งซื้อ"],
    stock: ["/admin/inventory", "เปิดคลังสินค้า"],
} as const;

// ลูกค้าปิด AI ไว้ไหม ใช้ค่าเดียวกับแชตลอย (AIKEY ใน assistant-widget/source.html)
const AI_OFF_KEY = "mj-ai-off";

type Turn = { question: string; reply: SecretaryReply };

export default function SecretaryChat({
    name,
    canAskAi,
    external = false,
    admin = false,
    reports,
    supportHref,
    avatarOwnerId,
    vip = false,
    dailyLimit,
}: {
    name: string;
    canAskAi: boolean;
    /** เพดานใช้ AI ต่อวันของบัญชี (แสดงในช่องอนุญาต) */
    dailyLimit?: number;
    external?: boolean;
    admin?: boolean;
    reports?: Record<"sales" | "orders" | "stock", boolean>;
    supportHref?: string;
    avatarOwnerId?: string;
    /** บัญชีเจ้าของตัวพิเศษ เลดี้สการ์เล็ต (ล็อกบัญชีเดียว) (← admin-desk.tsx) */
    vip?: boolean;
}) {
    const id = useId();
    const input = useRef<HTMLTextAreaElement>(null);
    const [text, setText] = useState("");
    const [turns, setTurns] = useState<Turn[]>([]);
    const history = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (history.current) history.current.scrollTop = history.current.scrollHeight;
    }, [turns]);
    // ลูกค้า: ร้านเปิด AI แล้วใช้เลย (มีข้อความบอกและปิดเองได้) · หลังบ้าน: ต้องติ๊กเองทุกครั้งเหมือนเดิม
    const [allowAi, setAllowAi] = useState(false);
    useEffect(() => {
        if (admin || !canAskAi) return;
        let off = false;
        try {
            off = localStorage.getItem(AI_OFF_KEY) === "yes";
        } catch {}
        setAllowAi(!off);
    }, [admin, canAskAi]);
    function changeAllowAi(on: boolean) {
        setAllowAi(on);
        if (admin) return;
        try {
            localStorage.setItem(AI_OFF_KEY, on ? "no" : "yes");
        } catch {}
    }
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const { avatar, members, chooseAvatar } = useSecretaryAvatar(avatarOwnerId, vip);
    const mood = pending ? "thinking" : turns.length > 0 && !error ? "happy" : "idle";
    const prompt = admin ? "วันนี้มีอะไรที่ควรจัดการก่อน" : "ชำระเงินแล้ว แต่สถานะยังไม่เปลี่ยน ควรทำอย่างไร";

    async function send(shortcut?: string) {
        const message = shortcut ?? text.trim();
        if (!message || pending) return;
        setPending(true);
        setError("");
        try {
            const reply = await askSecretary(
                {
                    message,
                    previous: admin ? [] : turns.slice(-2).map((turn) => turn.question),
                    allowAi: !shortcut && canAskAi && allowAi,
                },
                admin,
            );
            if (!reply.ok) setError(reply.error);
            else {
                setTurns((current) => [...current, { question: message, reply: reply.data }]);
                if (!shortcut) setText("");
            }
        } catch {
            setError("ส่งข้อความไม่ได้ ลองใหม่อีกครั้งนะคะ");
        } finally {
            setPending(false);
        }
    }

    return (
        <section aria-labelledby={id} className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <header className="flex flex-wrap items-center gap-4 rounded-2xl bg-pastel-pink p-4 text-foreground">
                <PersonalMascot avatar={avatar} members={members} onChoose={chooseAvatar} mood={mood} onChat={() => input.current?.focus()} />
                <div className="min-w-0 flex-[1_1_10rem]">
                    <h2 id={id} className="break-words font-display text-2xl">
                        คุยกับ{avatar.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        {avatar.en} · {avatar.kind}{name !== "น้องมะลิ" && ` · ${name}`}
                    </p>
                    <p className="mt-1 text-sm">
                        {admin
                            ? "กดดูรายงานได้ทันที หรือพิมพ์เลขออเดอร์เพื่อตรวจสถานะ"
                            : canAskAi
                              ? "ถามเรื่องสินค้า ราคา การสั่งซื้อ หรือปัญหาที่เจอได้เลยค่ะ"
                              : "เล่าอาการที่เจอได้เลยค่ะ เดี๋ยวช่วยหาวิธีจากคู่มือร้านให้"}
                    </p>
                </div>
            </header>
            {admin && reports && Object.values(reports).some(Boolean) && (
                <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                        {shortcuts.filter(([key]) => reports[key]).map(([key, label, question]) => (
                            <Button key={key} type="button" variant="soft" size="sm" disabled={pending}
                                onClick={() => void send(question)}>
                                {label}
                            </Button>
                        ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        ปุ่มรายงานอ่านข้อมูลจากร้านโดยตรง ไม่ใช้โควตา AI
                    </p>
                </div>
            )}
            <div ref={history} aria-live="polite" className="max-h-[28rem] space-y-3 overflow-y-auto">
                {turns.map(({ question, reply }, i) => (
                    <div key={i} className="space-y-2">
                        <p className="ml-auto w-fit max-w-[90%] break-words rounded-2xl rounded-tr-sm bg-primary px-4 py-2 text-sm text-primary-foreground">
                            {question}
                        </p>
                        <div className="flex items-end gap-2.5">
                            <div
                                aria-hidden="true"
                                className="relative size-10 shrink-0 overflow-hidden rounded-full bg-pastel-pink"
                            >
                                <Image
                                    src={`/assistant/chars/${avatar.id}-small.webp`}
                                    alt=""
                                    width={40}
                                    height={40}
                                    unoptimized
                                    className="size-full object-contain"
                                />
                            </div>
                            <div className="min-w-0 max-w-[85%] rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm break-words">
                                <span className="sr-only">{avatar.name}: </span>
                                <p className="whitespace-pre-wrap">{reply.answer}</p>
                                {admin && reply.links?.length ? (
                                    <div className="mt-2 flex flex-wrap gap-3">
                                        {reply.links.map((key) => (
                                            <Link key={key} href={destinations[key][0]}
                                                className="text-primary underline underline-offset-4">
                                                {destinations[key][1]}
                                            </Link>
                                        ))}
                                    </div>
                                ) : null}
                                {reply.pages?.length ? (
                                    <div className="mt-2 flex flex-wrap gap-3">
                                        {reply.pages.map((page) => (
                                            <Link key={page.href} href={page.href}
                                                className="text-primary underline underline-offset-4">
                                                {page.label}
                                            </Link>
                                        ))}
                                    </div>
                                ) : null}
                                {admin && reply.financial && (
                                    <div className="mt-3"><SalesSummary initial={reply.financial} /></div>
                                )}
                                <p className="mt-2 text-xs text-muted-foreground">
                                    {reply.quota === "user"
                                        ? "วันนี้ใช้ AI ครบโควตาของบัญชีแล้ว จึงตอบจากคู่มือร้าน (เริ่มนับใหม่เที่ยงคืน)"
                                        : reply.quota === "store"
                                          ? "AI ของร้านใช้ครบโควตาวันนี้แล้ว จึงตอบจากคู่มือร้าน"
                                          : reply.unavailable
                                        ? "ผู้ให้บริการยังตอบไม่ได้ จึงใช้คู่มือร้าน"
                                        : reply.mode === "ai"
                                          ? `คำตอบจาก AI${reply.remaining !== undefined ? ` · ใช้ได้อีก ${reply.remaining} ครั้งวันนี้` : ""}`
                                          : reply.mode === "work"
                                            ? reply.routedByAi ? "AI เลือกรายงาน · ข้อมูลจากระบบร้าน" : "ระบบร้าน · ไม่ใช้โควตา AI"
                                            : "คำแนะนำจากคู่มือร้าน"}
                                    {reply.sources.length > 0 && ` · ${reply.sources.join(" / ")}`}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <form
                className="space-y-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    void send();
                }}
            >
                <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="soft" size="sm" disabled={pending} onClick={() => setText(prompt)}>
                        ลองคำถามตัวอย่าง
                    </Button>
                    {turns.length > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={pending}
                            onClick={() => {
                                setTurns([]);
                                if (admin) setAllowAi(false); // ลูกค้าที่ปิด AI ไว้ ต้องปิดต่อ
                            }}
                        >
                            <X aria-hidden="true" /> ล้างบทสนทนา
                        </Button>
                    )}
                </div>
                <label className="block text-sm font-medium" htmlFor={`${id}-text`}>
                    ข้อความ
                </label>
                <textarea
                    ref={input}
                    id={`${id}-text`}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    disabled={pending}
                    placeholder={admin ? "เช่น ยอดขาย 7 วัน หรือเช็กสต็อกใกล้หมด" : "พิมพ์คำถามหรืออธิบายสิ่งที่เจอ"}
                    className="block w-full resize-y rounded-xl border border-input bg-background p-3 text-sm"
                />
                {canAskAi && (
                    <label className="flex items-start gap-2 text-xs text-muted-foreground">
                        <input
                            type="checkbox"
                            checked={allowAi}
                            onChange={(event) => changeAllowAi(event.target.checked)}
                            disabled={pending}
                            className="mt-0.5 accent-primary"
                        />
                        {external
                            ? admin
                                ? "ให้ Gemini ช่วยตีความคำถามเมื่อระบบร้านตอบไม่ได้ ส่งเฉพาะคำถามนี้และคู่มือสาธารณะ ห้ามใส่ข้อมูลลูกค้าหรือข้อมูลลับ"
                                : "ตอบด้วย AI: ส่งคำถามและข้อความก่อนหน้าไปยัง Google Gemini กรุณาละเว้นข้อมูลส่วนตัว รหัสผ่าน และ OTP"
                            : "ใช้โมเดล Ollama ที่ร้านตั้งค่าไว้เพื่อช่วยตอบ"}
                        {dailyLimit ? ` (ใช้ได้วันละ ${dailyLimit} ครั้ง ครบแล้วตอบจากคู่มือร้าน)` : ""}
                    </label>
                )}
                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" loading={pending} disabled={!text.trim()}>
                        <Send aria-hidden="true" /> ส่งข้อความ
                    </Button>
                    {supportHref && (
                        <Link
                            href={supportHref}
                            className="text-sm font-medium text-primary underline underline-offset-4"
                        >
                            ส่งเรื่องให้ทีมงาน
                        </Link>
                    )}
                </div>
            </form>
        </section>
    );
}
