"use client";

import { Check, Copy, ExternalLink, LogIn, MailSearch, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { lookupMailCode } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { ProductLogo } from "@/components/ui/product-logo";
import { cn } from "@/lib/utils";

/** บริการรับรหัส (key จาก varinzxify-api/src/modules/mail-codes/mail-code.registry.ts) → โลโก้แอป (ui/app-logos.tsx) */
const SERVICE_LOGO: Record<string, string> = {
    netflix: "brand:netflix",
    disney_plus: "brand:disney-plus",
    trueid: "brand:trueid",
    chatgpt: "brand:chatgpt",
    hbo_max: "brand:hbo-max",
    prime_video: "brand:prime-video",
};

type Service = { key: string; label: string; hint: string };
type Result =
    | {
          found: true;
          service: string;
          code: string | null;
          link: string | null;
          received_at: string;
          expires_at: string;
      }
    | { found: false; service: string; message: string };

/** นับถอยหลังถึงเวลาหมดอายุของรหัส (mm:ss) */
function useCountdown(until: string | null) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (!until) return;
        const t = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(t);
    }, [until]);
    if (!until) return null;
    const left = Math.max(0, Math.floor((new Date(until).getTime() - now) / 1000));
    return { left, text: `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}` };
}

/**
 * หน้า /code: เลือกบริการ → กรอกอีเมลบัญชี → แสดงรหัส/ลิงก์ยืนยันล่าสุด
 * ส่ง → lookupMailCode (app/actions/shop.ts) → API POST /mail-codes/lookup (varinzxify-api/src/modules/mail-codes)
 * ไม่เก็บอีเมล/รหัสในเครื่องลูกค้า (ไม่ใช้ localStorage)
 */
export default function MailCodeLookup({
    services,
    loginRequired,
    loggedIn,
    windowMinutes,
    initialService,
    initialEmail,
}: {
    services: Service[];
    loginRequired: boolean;
    loggedIn: boolean;
    windowMinutes: number;
    initialService?: string;
    initialEmail?: string;
}) {
    const [service, setService] = useState(
        services.some((s) => s.key === initialService) ? initialService! : (services[0]?.key ?? ""),
    );
    const [email, setEmail] = useState(initialEmail ?? "");
    const [result, setResult] = useState<Result | null>(null);
    const [copied, setCopied] = useState(false);
    const [pending, start] = useTransition();
    const current = services.find((s) => s.key === service);
    const countdown = useCountdown(result?.found ? result.expires_at : null);
    const expired = countdown?.left === 0;

    function search(e?: React.FormEvent) {
        e?.preventDefault();
        if (!service) return void toast.error("เลือกบริการก่อน");
        start(async () => {
            setResult(null);
            setCopied(false);
            const r = await lookupMailCode({ service, email: email.trim() });
            if (!r.ok) return void toast.error(r.message);
            setResult(r.data as Result);
            if (r.data.found) toast.success("พบรหัสล่าสุดแล้ว");
        });
    }

    async function copy(code: string) {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            toast.success("คัดลอกรหัสแล้ว");
        } catch {
            toast.error("คัดลอกไม่ได้ กรุณาคัดลอกเอง");
        }
    }

    if (loginRequired && !loggedIn)
        return (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-6 text-center">
                <p className="text-sm text-muted-foreground">เข้าสู่ระบบด้วยบัญชีที่ซื้อสินค้า เพื่อรับรหัสของบัญชีที่คุณซื้อไว้</p>
                <Button asChild>
                    <Link href="/login?next=/code">
                        <LogIn className="size-4" aria-hidden /> เข้าสู่ระบบ
                    </Link>
                </Button>
            </div>
        );

    return (
        <div className="space-y-6">
            {/* ขั้นที่ 1: เลือกบริการ */}
            <section aria-labelledby="step-1" className="space-y-3">
                <div>
                    <h2 id="step-1" className="font-medium">
                        1. เลือกบริการ
                    </h2>
                    <p className="text-sm text-muted-foreground">เลือกก่อนเริ่มค้นหาอีเมล</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {services.map((s) => {
                        const on = s.key === service;
                        return (
                            <button
                                key={s.key}
                                type="button"
                                aria-pressed={on}
                                onClick={() => {
                                    setService(s.key);
                                    setResult(null);
                                }}
                                className={cn(
                                    "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                                    on ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted",
                                )}
                            >
                                <span
                                    aria-hidden
                                    className={cn(
                                        "grid size-9 shrink-0 place-items-center rounded-lg",
                                        on ? "bg-primary text-primary-foreground" : "bg-muted",
                                    )}
                                >
                                    {on ? (
                                        <Check className="size-4" />
                                    ) : (
                                        <ProductLogo icon={SERVICE_LOGO[s.key] ?? "mail"} className="size-5" />
                                    )}
                                </span>
                                <span className="font-medium">{s.label}</span>
                            </button>
                        );
                    })}
                </div>
                {current && <p className="text-sm text-muted-foreground">{current.hint}</p>}
            </section>

            {/* ขั้นที่ 2: กรอกอีเมลแล้วค้นหา */}
            <section aria-labelledby="step-2" className="space-y-3">
                <div>
                    <h2 id="step-2" className="font-medium">
                        2. ค้นหาอีเมลยืนยัน
                    </h2>
                    <p className="text-sm text-muted-foreground">ระบบจะแสดงเฉพาะอีเมลล่าสุดภายใน {windowMinutes} นาที</p>
                </div>
                <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1 space-y-1">
                        <Label htmlFor="code-email">อีเมลที่ใช้รับรหัส (อีเมลบัญชีที่ซื้อ)</Label>
                        <Input
                            id="code-email"
                            type="email"
                            inputMode="email"
                            autoComplete="off"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@example.com"
                        />
                    </div>
                    <Button type="submit" loading={pending} className="sm:w-40">
                        <MailSearch className="size-4" aria-hidden /> ค้นหารหัส
                    </Button>
                </form>
            </section>

            {/* ผลลัพธ์ */}
            {result && (
                <section aria-live="polite" className="space-y-3 rounded-2xl border border-border bg-card p-5">
                    {result.found ? (
                        <>
                            <p className="text-sm text-muted-foreground">
                                อีเมลล่าสุดจาก {current?.label} · ได้รับเมื่อ{" "}
                                {new Date(result.received_at).toLocaleTimeString("th-TH", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                })}{" "}
                                น.
                            </p>
                            {result.code && (
                                <div className="flex flex-wrap items-center gap-3">
                                    <span
                                        className={cn(
                                            "font-mono text-4xl font-semibold tracking-[0.3em]",
                                            expired && "text-muted-foreground line-through",
                                        )}
                                    >
                                        {result.code}
                                    </span>
                                    <Button size="sm" variant="soft" onClick={() => copy(result.code!)}>
                                        {copied ? (
                                            <Check className="size-4" aria-hidden />
                                        ) : (
                                            <Copy className="size-4" aria-hidden />
                                        )}{" "}
                                        คัดลอก
                                    </Button>
                                </div>
                            )}
                            {result.link && (
                                <Button asChild variant={result.code ? "outline" : "default"}>
                                    <a href={result.link} target="_blank" rel="noopener noreferrer">
                                        <ExternalLink className="size-4" aria-hidden /> เปิดลิงก์ยืนยัน
                                    </a>
                                </Button>
                            )}
                            {countdown && (
                                <p className={cn("text-sm", expired ? "text-destructive" : "text-success")}>
                                    {expired
                                        ? "รหัสนี้หมดอายุแล้ว — กดส่งรหัสใหม่ในแอป แล้วค้นหาอีกครั้ง"
                                        : `ใช้ได้อีก ${countdown.text} นาที`}
                                </p>
                            )}
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">{result.message}</p>
                    )}
                    <Button size="sm" variant="ghost" loading={pending} onClick={() => search()}>
                        <RotateCw className="size-4" aria-hidden /> ค้นหาอีกครั้ง
                    </Button>
                </section>
            )}
        </div>
    );
}
