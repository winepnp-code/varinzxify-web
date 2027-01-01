"use client";

import { serializeCookieHeader } from "@supabase/ssr";
import { useState } from "react";

import { FieldError } from "@/components/ui/label";
import { SocialButton } from "@/components/ui/social-button";
import type { AuthProvider, SocialProvider } from "@/lib/auth-providers";
import { OAUTH_CALLBACK, OAUTH_RETURN_COOKIE } from "@/lib/auth-redirect";
import { getBrowserClient, setRememberLogin } from "@/lib/supabase/client";
import { supabaseCookieOptions } from "@/lib/supabase/cookie-options";

const labels: Record<AuthProvider, string> = {
    google: "Google",
    discord: "Discord",
    facebook: "Facebook",
};

export default function SocialAuthButtons({
    providers,
    next = "/account",
    fallbackPath = "login",
    remember,
    disabled = false,
    referralCode,
}: {
    providers: SocialProvider[];
    next?: string;
    fallbackPath?: "login" | "register";
    remember?: boolean;
    disabled?: boolean;
    /** รหัสคนชวนจาก /register?ref= เก็บไว้กับเว็บระหว่างไปล็อกอิน แล้ว /auth/callback ส่งให้ API */
    referralCode?: string;
}) {
    const [pending, setPending] = useState<AuthProvider | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function signIn(provider: AuthProvider) {
        if (disabled || pending || !providers.some((item) => item.id === provider && item.ready)) return;
        setPending(provider);
        setError(null);
        try {
            if (remember !== undefined) setRememberLogin(remember);
            // ใช้สิทธิ์พื้นฐานของ Supabase สำหรับระบุตัวตนและอีเมลเท่านั้น
            const { data, error: authError } = await getBrowserClient().auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: `${window.location.origin}${OAUTH_CALLBACK}`,
                    skipBrowserRedirect: true,
                },
            });
            if (authError) throw authError;
            // ใช้ callback ตรงตามรายการที่ Supabase อนุญาต เก็บปลายทางไว้ที่เว็บชั่วคราว
            const state = new URLSearchParams({ next, fallback: fallbackPath });
            if (referralCode) state.set("ref", referralCode);
            if (data.flowId) state.set("flowId", data.flowId);
            document.cookie = serializeCookieHeader(OAUTH_RETURN_COOKIE, state.toString(), {
                ...supabaseCookieOptions,
                path: OAUTH_CALLBACK,
                maxAge: 600,
            });
            window.location.assign(data.url);
        } catch {
            setPending(null);
            setError(`เชื่อมต่อ ${labels[provider]} ไม่สำเร็จ กรุณาลองอีกครั้ง`);
        }
    }

    if (!providers.length) return null;

    return (
        <div className="space-y-2.5">
            <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                {fallbackPath === "register" ? "หรือสมัครด้วย" : "หรือเข้าสู่ระบบด้วย"}
                <span className="h-px flex-1 bg-border" />
            </div>
            <div className="grid auto-cols-fr grid-flow-col gap-2">
                {providers.map(({ id: provider, ready }) => (
                    <SocialButton
                        key={provider}
                        brand={provider}
                        size="sm"
                        loading={pending === provider}
                        disabled={disabled || !ready || pending !== null}
                        className={ready ? "min-w-0 px-2 text-xs" : "min-w-0 px-2 text-xs opacity-50 grayscale"}
                        onClick={() => void signIn(provider)}
                    >
                        {labels[provider]}
                    </SocialButton>
                ))}
            </div>
            {providers.some(({ ready }) => !ready) && (
                <p className="text-center text-[11px] leading-4 text-muted-foreground">
                    {providers
                        .filter(({ ready }) => !ready)
                        .map(({ id }) => labels[id])
                        .join(", ")}{" "}
                    ยังไม่เปิดให้บริการ
                </p>
            )}
            <FieldError>{error}</FieldError>
        </div>
    );
}
