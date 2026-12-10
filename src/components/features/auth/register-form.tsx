"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { checkUsername } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { SuccessState } from "@/components/ui/states";
import { googleSignInEnabled } from "@/lib/env";
import { getBrowserClient } from "@/lib/supabase/client";
import { usernameRule } from "@/lib/validators/profile";

import GoogleButton from "./google-button";
import { PasswordStrength, passwordRule } from "./password-strength";
import { UsernameRules } from "./username-rules";

const schema = z
    .object({
        // ชื่อผู้ใช้: ตั้งครั้งเดียว (DB trigger handle_new_user บันทึกจาก metadata → migration 20261230000000_profile_v2.sql)
        username: usernameRule,
        display_name: z.string().trim().min(1, "กรุณากรอกชื่อ").max(60),
        email: z.email("อีเมลไม่ถูกต้อง"),
        password: passwordRule,
        confirm: z.string(),
        accept: z.literal(true, { error: "กรุณายอมรับเงื่อนไข" }),
    })
    .refine((v) => v.password === v.confirm, { message: "รหัสผ่านไม่ตรงกัน", path: ["confirm"] });

type Form = z.input<typeof schema>;

export function RegisterForm({ referralCode }: { referralCode?: string }) {
    const router = useRouter();
    const [sent, setSent] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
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

    if (sent) return <SuccessState title="ตรวจสอบอีเมลของคุณ" hint={`ส่งลิงก์ยืนยันไปที่ ${sent} แล้ว กดลิงก์เพื่อเปิดใช้งานบัญชี`} />;

    return (
        <div className="flex flex-col gap-5">
            <h1 className="text-2xl">สมัครสมาชิก</h1>
            {/* Google ต้องใช้ Supabase จริง */}
            {googleSignInEnabled && (
                <>
                    <GoogleButton />
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="h-px flex-1 bg-border" />
                        หรือ
                        <span className="h-px flex-1 bg-border" />
                    </div>
                </>
            )}
            <form
                noValidate
                className="flex flex-col gap-4"
                onSubmit={handleSubmit(async (data) => {
                    setError(null);
                    if (!(await usernameFree(data.username)))
                        return setFieldError("username", { message: "ชื่อผู้ใช้นี้มีคนใช้แล้ว เลือกชื่ออื่น" });
                    const { data: result, error: err } = await getBrowserClient().auth.signUp({
                        email: data.email,
                        password: data.password,
                        options: {
                            data: {
                                display_name: data.display_name,
                                username: data.username,
                                ...(referralCode ? { referral_code: referralCode } : {}),
                            },
                            emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
                        },
                    });
                    if (err) return setError("สมัครไม่สำเร็จ กรุณาลองใหม่หรือใช้อีเมลอื่น");
                    // ไม่ต้องยืนยันอีเมล (เช่น Supabase จำลองบนเครื่อง) = เข้าสู่ระบบแล้ว
                    if (result.session) {
                        router.replace("/account");
                        router.refresh();
                        return;
                    }
                    setSent(data.email);
                })}
            >
                <div className="flex flex-col gap-2">
                    <Label htmlFor="username">ชื่อผู้ใช้ (ใช้เข้าสู่ระบบแทนอีเมลได้)</Label>
                    <Input
                        id="username"
                        autoComplete="username"
                        placeholder="a-z, 0-9, _ (4–20 ตัว)"
                        maxLength={20}
                        {...register("username", {
                            onBlur: (e: React.FocusEvent<HTMLInputElement>) => void usernameFree(e.target.value),
                            onChange: () => setNameStatus(null),
                        })}
                        aria-invalid={Boolean(errors.username) || nameStatus?.ok === false}
                        aria-describedby="username-hint username-rules"
                    />
                    <p id="username-hint" className="text-xs text-muted-foreground">
                        ตั้งได้ครั้งเดียว เปลี่ยนเองไม่ได้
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
                    <UsernameRules id="username-rules" value={username ?? ""} />
                </div>
                {[
                    { id: "display_name", label: "ชื่อที่แสดง", type: "text", auto: "nickname" },
                    { id: "email", label: "อีเมล", type: "email", auto: "email" },
                    { id: "password", label: "รหัสผ่าน", type: "password", auto: "new-password" },
                    { id: "confirm", label: "ยืนยันรหัสผ่าน", type: "password", auto: "new-password" },
                ].map((f) => (
                    <div key={f.id} className="flex flex-col gap-2">
                        <Label htmlFor={f.id}>{f.label}</Label>
                        <Input
                            id={f.id}
                            type={f.type}
                            autoComplete={f.auto}
                            {...register(f.id as "email")}
                            aria-invalid={Boolean(errors[f.id as keyof Form])}
                            aria-describedby={f.id === "password" ? "register-password-strength" : undefined}
                        />
                        {f.id === "password" && <PasswordStrength id="register-password-strength" value={password} />}
                        <FieldError>{errors[f.id as keyof Form]?.message}</FieldError>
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
                <FieldError>{error}</FieldError>
                <Button type="submit" size="lg" loading={isSubmitting}>
                    สมัครสมาชิก
                </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
                มีบัญชีแล้ว?{" "}
                <Link href="/login" className="text-primary hover:underline">
                    เข้าสู่ระบบ
                </Link>
            </p>
        </div>
    );
}
