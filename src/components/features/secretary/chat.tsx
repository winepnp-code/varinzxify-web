"use client";

import { Send, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";

import { askSecretary } from "@/app/actions/secretary";
import { Button } from "@/components/ui/button";
import type { SecretaryReply } from "@/lib/secretary";

import SecretaryMascot from "./mascot";
import { PersonalMascot, useSecretaryAvatar } from "./personal-mascot";

type Turn = { question: string; reply: SecretaryReply };

export default function SecretaryChat({
    name,
    canAskAi,
    external = false,
    admin = false,
    supportHref,
    avatarOwnerId,
    dailyLimit,
}: {
    name: string;
    canAskAi: boolean;
    /** เพดานใช้ AI ต่อวันของบัญชี (แสดงในช่องอนุญาต) */
    dailyLimit?: number;
    external?: boolean;
    admin?: boolean;
    supportHref?: string;
    avatarOwnerId?: string;
}) {
    const id = useId();
    const [text, setText] = useState("");
    const [turns, setTurns] = useState<Turn[]>([]);
    const [allowAi, setAllowAi] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const { avatar, chooseAvatar } = useSecretaryAvatar(avatarOwnerId);
    const mood = pending ? "thinking" : turns.length > 0 && !error ? "happy" : "idle";
    const prompt = admin ? "วันนี้มีอะไรที่ควรจัดการก่อน" : "ชำระเงินแล้ว แต่สถานะยังไม่เปลี่ยน ควรทำอย่างไร";

    async function send() {
        const message = text.trim();
        if (!message || pending) return;
        setPending(true);
        setError("");
        try {
            const reply = await askSecretary(
                {
                    message,
                    previous: turns.slice(-2).map((turn) => turn.question),
                    allowAi: canAskAi && allowAi,
                },
                admin,
            );
            if (!reply.ok) setError(reply.error);
            else {
                setTurns((current) => [...current, { question: message, reply: reply.data }]);
                setText("");
            }
        } catch {
            setError("ส่งข้อความไม่ได้ ลองใหม่อีกครั้งนะคะ");
        } finally {
            setPending(false);
        }
    }

    return (
        <section aria-labelledby={id} className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <header className="flex flex-wrap items-center gap-4 rounded-2xl bg-pastel-pink p-4">
                {avatarOwnerId ? (
                    <PersonalMascot avatar={avatar} onChoose={chooseAvatar} mood={mood} />
                ) : (
                    <SecretaryMascot mood={mood} />
                )}
                <div
                    className={
                        avatarOwnerId ? "min-w-0 flex-[1_1_10rem] text-[#552a43]" : "min-w-0 flex-1 text-[#552a43]"
                    }
                >
                    <h2 id={id} className="break-words font-display text-2xl">
                        คุยกับ{name}
                    </h2>
                    <p className="mt-1 text-sm">
                        {admin
                            ? "ชวนคุยเรื่องร้าน หรือให้ช่วยเปิดตัวอย่างงานที่ต้องจัดการ"
                            : "เล่าอาการที่เจอได้เลยค่ะ เดี๋ยวช่วยหาวิธีจากคู่มือร้านให้"}
                    </p>
                </div>
            </header>
            <div aria-live="polite" className="max-h-[28rem] space-y-3 overflow-y-auto">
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
                                {avatarOwnerId ? (
                                    <Image
                                        src={`/secretary-avatars/${avatar.id}.webp`}
                                        alt=""
                                        width={40}
                                        height={40}
                                        unoptimized
                                        className="size-full object-contain"
                                    />
                                ) : (
                                    <SecretaryMascot compact />
                                )}
                            </div>
                            <div className="min-w-0 max-w-[85%] rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm break-words">
                                <span className="sr-only">{name}: </span>
                                <p className="whitespace-pre-wrap">{reply.answer}</p>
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
                                            ? "ข้อมูลล่าสุด"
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
                                setAllowAi(false);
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
                    id={`${id}-text`}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    disabled={pending}
                    placeholder="พิมพ์คำถามหรืออธิบายสิ่งที่เจอ"
                    className="block w-full resize-y rounded-xl border border-input bg-background p-3 text-sm"
                />
                {canAskAi && (
                    <label className="flex items-start gap-2 text-xs text-muted-foreground">
                        <input
                            type="checkbox"
                            checked={allowAi}
                            onChange={(event) => setAllowAi(event.target.checked)}
                            disabled={pending}
                            className="mt-0.5 accent-primary"
                        />
                        {external
                            ? "อนุญาตให้ส่งคำถามและข้อความก่อนหน้าไปยัง Google Gemini กรุณาละเว้นข้อมูลส่วนตัว รหัสผ่าน และ OTP"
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
