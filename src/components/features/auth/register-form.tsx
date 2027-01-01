"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { checkUsername, registerAccount } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { SuccessState } from "@/components/ui/states";
import type { SocialProvider } from "@/lib/auth-providers";
import { usernameRule } from "@/lib/validators/profile";

import { PasswordStrength, passwordRule } from "./password-strength";
import PasswordInput from "./password-input";
import { ResendConfirmation } from "./resend-confirmation";
import { signupErrorMessage } from "./signup-error";
import SocialAuthButtons from "./social-auth-buttons";
import { captchaError, useTurnstile } from "./turnstile";
import { UsernameRules } from "./username-rules";

const schema = z
    .object({
        // ชื่อผู้ใช้: ตั้งครั้งเดียว (DB trigger handle_new_user บันทึกจาก metadata → migration 20261230000000_profile_v2.sql)
        username: usernameRule,
        email: z.email("อีเมลไม่ถูกต้อง"),
        password: passwordRule,
        confirm: z.string(),
        accept: z.literal(true, { error: "กรุณายอมรับเงื่อนไข" }),
    })
    .refine((v) => v.password === v.confirm, { message: "รหัสผ่านไม่ตรงกัน", path: ["confirm"] });

type Form = z.input<typeof schema>;

export function RegisterForm({
    referralCode,
    offer,
    providers,
    oauthError = false,
}: {
    referralCode?: string;
    /** กติกาชวนเพื่อน (null = ปิดระบบ หรือไม่ได้มาจากลิงก์ชวน) */
    offer?: { friend_baht: number; min_spend_baht: number } | null;
    providers: SocialProvider[];
    oauthError?: boolean;
}) {
    // Cloudflare Turnstile (turnstile.tsx) → token ส่งไปกับ registerAccount ให้ API ตรวจ (login-turnstile.ts)
    const captcha = useTurnstile("register");
    const [sent, setSent] = useState<string | null>(null);
    // โหมดพัฒนาบนเครื่องไม่ส่งอีเมลจริง → API คืนลิงก์ยืนยันมาให้กดจากหน้านี้
    const [devLink, setDevLink] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(
        oauthError ? "สมัครสมาชิกไม่สำเร็จ กรุณาลองอีกครั้งในเบราว์เซอร์เดิม" : null,
    );
    // ผลเช็กชื่อผู้ใช้ว่าง (เช็กตอนออกจากช่อง และก่อนส่ง) → checkUsername → GET /users/username-available
    // suggestions = ชื่อที่ว่างจริง 3 ชื่อ (API เสนอมาเมื่อชื่อที่พิมพ์มีคนใช้แล้ว) กดแล้วกรอกให้
    const [nameStatus, setNameStatus] = useState<{ ok: boolean; text: string; suggestions?: string[] } | null>(null);
    const {
        register,
        control,
        handleSubmit,
        setError: setFieldError,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<Form>({ resolver: zodResolver(schema) });

    async function usernameFree(raw: string) {
        setNameStatus(null);
        const parsed = usernameRule.safeParse(raw);
        if (!parsed.success) {
            // กรอกแล้วแต่รูปแบบผิด/คำสงวน → บอกทันทีตอนออกจากช่อง
            if (raw.trim()) setNameStatus({ ok: false, text: parsed.error.issues[0]?.message ?? "ชื่อผู้ใช้ไม่ถูกต้อง" });
            return false;
        }
        const res = await checkUsername(parsed.data);
        if (!res.ok) return true; // เช็กไม่ได้ ปล่อยให้สมัครต่อ (trigger ในฐานข้อมูลกันชื่อซ้ำอีกชั้น)
        setNameStatus(
            res.data.available
                ? { ok: true, text: `@${parsed.data} ใช้ได้` }
                : { ok: false, text: res.data.reason ?? "ชื่อผู้ใช้นี้มีคนใช้แล้ว", suggestions: res.data.suggestions },
        );
        return res.data.available;
    }
    const password = useWatch({ control, name: "password", defaultValue: "" });
    const username = useWatch({ control, name: "username", defaultValue: "" });

    /** กดชื่อที่ระบบเสนอ → กรอกลงช่องแล้วเช็กซ้ำอีกรอบ */
    function pickSuggestion(name: string) {
        setValue("username", name, { shouldValidate: true });
        void usernameFree(name);
    }

    if (sent)
        return (
            <SuccessState title="ตรวจสอบอีเมลของคุณ" hint={`ส่งลิงก์ยืนยันไปที่ ${sent} แล้ว กดลิงก์เพื่อเปิดใช้งานบัญชี`}>
                {/* ไม่ได้รับอีเมล → ส่งซ้ำได้ (resend-confirmation.tsx) */}
                <ResendConfirmation email={sent} />
                {devLink && (
                    <a href={devLink} className="text-sm text-primary underline">
                        เปิดลิงก์ยืนยัน (โหมดพัฒนาบนเครื่อง)
                    </a>
                )}
            </SuccessState>
        );

    return (
        <div className="flex flex-col gap-3">
            <h1 className="text-2xl">สมัครสมาชิก</h1>
            {/* มาจากลิงก์ชวนเพื่อน: บอกว่าจะได้อะไร (เงื่อนไขเต็มที่ /account/referrals) */}
            {offer && (
                <p className="rounded-xl bg-pastel-mint p-3 text-sm">
                    สมัครผ่านลิงก์ชวนเพื่อน
                    {offer.friend_baht > 0 &&
                        ` ซื้อสินค้าที่ร่วมรายการครบ ${offer.min_spend_baht.toLocaleString("th-TH")} บาท รับเครดิต ${offer.friend_baht} บาท`}
                </p>
            )}
            <form
                noValidate
                className="flex flex-col gap-3"
                onSubmit={handleSubmit(async (data) => {
                    if (!captcha.ready) return;
                    setError(null);
                    if (!(await usernameFree(data.username)))
                        return setFieldError("username", { message: "ชื่อผู้ใช้นี้มีคนใช้แล้ว เลือกชื่ออื่น" });
                    // สมัครผ่าน API → API สร้างลิงก์ยืนยันและส่งอีเมลจากร้านเอง (ไม่ติดเพดานอีเมลของ Supabase)
                    const res = await registerAccount({
                        email: data.email,
                        password: data.password,
                        username: data.username,
                        ...(referralCode ? { referral_code: referralCode } : {}),
                        captchaToken: captcha.token,
                    });
                    if (!res.ok) {
                        captcha.reset();
                        return setError(res.code === "captcha_failed" ? captchaError : signupErrorMessage(res));
                    }
                    setDevLink(res.data.dev_link ?? null);
                    setSent(data.email);
                })}
            >
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="username">ชื่อผู้ใช้</Label>
                    <Input
                        id="username"
                        autoComplete="username"
                        placeholder="a-z, 0-9, _ · 4–20 ตัว"
                        maxLength={20}
                        {...register("username", {
                            onBlur: (e: React.FocusEvent<HTMLInputElement>) => void usernameFree(e.target.value),
                            onChange: () => setNameStatus(null),
                        })}
                        aria-invalid={Boolean(errors.username) || nameStatus?.ok === false}
                        aria-describedby="username-hint username-rules"
                    />
                    <p id="username-hint" className="text-xs text-muted-foreground">
                        ใช้เข้าสู่ระบบได้ · ตั้งได้ครั้งเดียว
                        {nameStatus && (
                            <span className={nameStatus.ok ? " text-success" : " text-destructive"}>
                                {" "}
                                · {nameStatus.text}
                            </span>
                        )}
                    </p>
                    {nameStatus?.suggestions && nameStatus.suggestions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="text-muted-foreground">ลองชื่อนี้ (ว่าง):</span>
                            {nameStatus.suggestions.map((n) => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => pickSuggestion(n)}
                                    className="rounded-full border border-primary/40 bg-primary/5 px-2.5 py-1 font-medium text-primary transition hover:bg-primary/10"
                                >
                                    @{n}
                                </button>
                            ))}
                        </div>
                    )}
                    <FieldError>{errors.username?.message}</FieldError>
                    <details id="username-rules" className="text-xs text-muted-foreground">
                        <summary className="w-fit cursor-pointer text-primary">กติกาชื่อผู้ใช้</summary>
                        <div className="pt-2">
                            <UsernameRules value={username ?? ""} />
                        </div>
                    </details>
                </div>
                {([
                    { id: "email", label: "อีเมล / Email", type: "email", auto: "email" },
                    { id: "password", label: "รหัสผ่าน / Password", type: "password", auto: "new-password" },
                    { id: "confirm", label: "ยืนยันรหัสผ่าน / Repeat Password", type: "password", auto: "new-password" },
                ] as const).map((f) => (
                    <div key={f.id} className="flex flex-col gap-1.5">
                        <Label htmlFor={f.id}>{f.label}</Label>
                        {f.type === "password" ? (
                            <PasswordInput
                                id={f.id}
                                autoComplete={f.auto}
                                {...register(f.id)}
                                aria-invalid={Boolean(errors[f.id])}
                                aria-describedby={f.id === "password" ? "register-password-strength" : undefined}
                            />
                        ) : (
                            <Input
                                id={f.id}
                                type={f.type}
                                autoComplete={f.auto}
                                {...register(f.id)}
                                aria-invalid={Boolean(errors[f.id])}
                            />
                        )}
                        {f.id === "password" && <PasswordStrength id="register-password-strength" value={password} compact />}
                        <FieldError>{errors[f.id]?.message}</FieldError>
                    </div>
                ))}
                <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" {...register("accept")} className="mt-0.5 size-4 accent-primary" />
                    <span>
                        ยอมรับ{" "}
                        <Link href="/terms" className="text-primary hover:underline">
                            เงื่อนไขการใช้บริการ
                        </Link>{" "}
                        และ{" "}
                        <Link href="/privacy" className="text-primary hover:underline">
                            นโยบายความเป็นส่วนตัว
                        </Link>{" "}
                        (PDPA)
                    </span>
                </label>
                <FieldError>{errors.accept?.message}</FieldError>
                {captcha.field}
                <FieldError>{error}</FieldError>
                <Button type="submit" size="lg" loading={isSubmitting} disabled={!captcha.ready}>
                    สมัครสมาชิก
                </Button>
            </form>
            <SocialAuthButtons providers={providers} fallbackPath="register" referralCode={referralCode} />
            <p className="text-center text-sm text-muted-foreground">
                มีบัญชีแล้ว?{" "}
                <Link href="/login" className="text-primary hover:underline">
                    เข้าสู่ระบบ
                </Link>
            </p>
        </div>
    );
}
