"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/label";
import { publicEnv } from "@/lib/env";

type Action = "login" | "register" | "recover";
type Token = string | undefined;
type Turnstile = {
    render(
        container: HTMLElement,
        options: {
            sitekey: string;
            action: Action;
            size: "flexible" | "compact";
            "response-field": false;
            callback: (token: string) => void;
            "expired-callback": () => void;
            "timeout-callback": () => void;
            "error-callback": () => boolean;
        },
    ): string;
    remove(id: string): void;
};

export const captchaError = "กรุณายืนยันว่าคุณไม่ใช่บอตอีกครั้ง";

// token ใช้ได้ครั้งเดียว เมื่อส่งไปตรวจแล้วต้องขอใหม่ก่อนลองอีกครั้ง
export function useTurnstile(action: Action) {
    const sitekey = publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const [token, setToken] = useState<Token>();
    const [attempt, setAttempt] = useState(0);
    function reset() {
        setToken(undefined);
        setAttempt((n) => n + 1);
    }
    return {
        token,
        ready: !sitekey || Boolean(token),
        reset,
        field: sitekey ? (
            <Challenge key={attempt} sitekey={sitekey} action={action} onToken={setToken} retry={reset} />
        ) : null,
    };
}

function Challenge({
    sitekey,
    action,
    onToken,
    retry,
}: {
    sitekey: string;
    action: Action;
    onToken: (value: Token) => void;
    retry: () => void;
}) {
    const container = useRef<HTMLDivElement>(null);
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!loaded || !container.current) return;
        const api = (window as Window & { turnstile?: Turnstile }).turnstile;
        if (!api) return setFailed(true);
        let active = true;
        function update(token?: string, error = false) {
            if (!active) return;
            onToken(token);
            setFailed(error);
        }
        try {
            const id = api.render(container.current, {
                sitekey,
                action,
                // แบบ flexible มีความกว้างขั้นต่ำ 300px จึงใช้แบบเล็กบนจอแคบ
                size: container.current.clientWidth < 300 ? "compact" : "flexible",
                "response-field": false,
                callback: (token) => update(token),
                "expired-callback": () => update(),
                "timeout-callback": () => update(undefined, true),
                "error-callback": () => {
                    update(undefined, true);
                    return true;
                },
            });
            return () => {
                active = false;
                api.remove(id);
            };
        } catch {
            update(undefined, true);
        }
    }, [loaded, sitekey, action, onToken]);

    return (
        <div className="min-h-16" aria-label="ตรวจสอบบอตด้วย Cloudflare">
            <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
                onReady={() => setLoaded(true)}
                onError={() => setFailed(true)}
            />
            {!loaded && !failed && (
                <p role="status" className="py-5 text-center text-sm text-muted-foreground">
                    กำลังโหลดการยืนยัน…
                </p>
            )}
            <div ref={container} className="mx-auto" />
            {failed && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <FieldError>ตรวจสอบบอตไม่สำเร็จ</FieldError>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={loaded ? retry : () => location.reload()}
                    >
                        ลองอีกครั้ง
                    </Button>
                </div>
            )}
        </div>
    );
}
