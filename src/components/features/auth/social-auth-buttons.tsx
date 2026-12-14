"use client";

import { useState } from "react";

import { FieldError } from "@/components/ui/label";
import { SocialButton } from "@/components/ui/social-button";
import type { AuthProvider } from "@/lib/auth-providers";
import { socialSignInEnabled } from "@/lib/env";
import { getBrowserClient, setRememberLogin } from "@/lib/supabase/client";

const labels: Record<AuthProvider, string> = {
    google: "Google",
    discord: "Discord",
    facebook: "Facebook",
};

const scopes: Record<AuthProvider, string> = {
    google: "email profile",
    discord: "identify email",
    facebook: "email,public_profile",
};

export default function SocialAuthButtons({
    providers,
    next = "/account",
    fallbackPath = "login",
    remember,
    disabled = false,
}: {
    providers: AuthProvider[];
    next?: string;
    fallbackPath?: "login" | "register";
    remember?: boolean;
    disabled?: boolean;
}) {
    const [pending, setPending] = useState<AuthProvider | null>(null);
    const [error, setError] = useState<string | null>(null);
    const unavailable = !socialSignInEnabled;

    async function signIn(provider: AuthProvider) {
        if (unavailable) return;
        setPending(provider);
        setError(null);
        try {
            if (remember !== undefined) setRememberLogin(remember);
            const { error: authError } = await getBrowserClient().auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}&fallback=${fallbackPath}`,
                    scopes: scopes[provider],
                },
            });
            if (authError) throw authError;
        } catch {
            setPending(null);
            setError(`เชื่อมต่อ ${labels[provider]} ไม่สำเร็จ กรุณาตรวจสอบการตั้งค่า OAuth ใน Supabase`);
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
            <div className="grid grid-cols-3 gap-2">
                {providers.map((provider) => (
                    <SocialButton
                        key={provider}
                        brand={provider}
                        size="sm"
                        loading={pending === provider}
                        disabled={disabled || unavailable || pending !== null}
                        className={unavailable ? "min-w-0 px-2 text-xs opacity-50 grayscale" : "min-w-0 px-2 text-xs"}
                        onClick={() => void signIn(provider)}
                    >
                        {labels[provider]}
                    </SocialButton>
                ))}
            </div>
            {unavailable && (
                <p className="text-center text-[11px] leading-4 text-muted-foreground">
                    ต้องเชื่อมต่อ Supabase โปรเจกต์จริงและตั้งค่า OAuth ก่อนใช้งาน
                </p>
            )}
            <FieldError>{error}</FieldError>
        </div>
    );
}
