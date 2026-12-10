"use client";

import { AtSign } from "lucide-react";
import { useState, useTransition } from "react";

import { setUsername } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import { usernameRule } from "@/lib/validators/profile";

import { UsernameRules } from "../auth/username-rules";

/**
 * การ์ด "ตั้งชื่อผู้ใช้" สำหรับบัญชีที่ยังไม่มี (สมัครก่อนมีระบบนี้ / สมัครด้วย Google)
 * ตั้งได้ครั้งเดียว → setUsername (app/actions/account.ts) → POST /me/username
 */
export function UsernameSetup() {
    const [value, setValue] = useState("");
    const [pending, start] = useTransition();
    const check = usernameRule.safeParse(value);
    const error = value && !check.success ? check.error.issues[0]?.message : null;

    return (
        <section
            aria-labelledby="username-setup"
            className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-5"
        >
            <h2 id="username-setup" className="flex items-center gap-2 text-lg">
                <AtSign aria-hidden="true" className="size-5 text-primary" />
                ตั้งชื่อผู้ใช้ของคุณ
            </h2>
            <p className="text-sm text-muted-foreground">
                ใช้ a-z, 0-9 และ _ ยาว 4–20 ตัว · <strong className="text-foreground">ตั้งได้ครั้งเดียว เปลี่ยนเองไม่ได้</strong>
            </p>
            <form
                className="flex flex-wrap items-start gap-2"
                action={() =>
                    start(async () => {
                        if (!check.success) return void toast.error(error ?? "ชื่อผู้ใช้ไม่ถูกต้อง");
                        const ok = await confirm({
                            title: `ใช้ชื่อ @${check.data} ?`,
                            description: "ตั้งแล้วเปลี่ยนเองไม่ได้ ตรวจตัวสะกดให้แน่ใจก่อนยืนยัน",
                        });
                        if (!ok) return;
                        const res = await setUsername(check.data);
                        if (res.ok) toast.success(`ตั้งชื่อผู้ใช้ @${check.data} แล้ว`);
                        else toast.error(res.message);
                    })
                }
            >
                <div className="flex min-w-56 flex-1 flex-col gap-1">
                    <label htmlFor="new-username" className="sr-only">
                        ชื่อผู้ใช้
                    </label>
                    <Input
                        id="new-username"
                        value={value}
                        onChange={(e) => setValue(e.target.value.toLowerCase().replace(/\s/g, ""))}
                        placeholder="เช่น napa_99"
                        maxLength={20}
                        autoComplete="username"
                        aria-invalid={!!error}
                        aria-describedby={error ? "new-username-error" : undefined}
                    />
                    {error && (
                        <p id="new-username-error" className="text-xs text-destructive">
                            {error}
                        </p>
                    )}
                    <UsernameRules value={value} />
                </div>
                <Button type="submit" loading={pending} disabled={!check.success}>
                    ตั้งชื่อผู้ใช้
                </Button>
            </form>
        </section>
    );
}
