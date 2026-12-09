import { ShieldBan } from "lucide-react";
import type { Metadata } from "next";

import { signOut } from "@/app/actions/account";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "บัญชีถูกระงับ", robots: { index: false } };

/** ผู้ใช้ที่ถูกแบนระหว่างที่ยังเข้าสู่ระบบอยู่ถูกส่งมาที่นี่ (lib/auth.ts) */
export default function BannedPage() {
    return (
        <main className="grid min-h-dvh place-items-center p-6">
            <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
                <span className="grid size-16 place-items-center rounded-full bg-destructive/10 text-destructive">
                    <ShieldBan className="size-8" aria-hidden="true" />
                </span>
                <h1 className="text-2xl">บัญชีถูกระงับการใช้งาน</h1>
                <p className="text-sm text-muted-foreground">
                    บัญชีนี้ไม่สามารถเข้าสู่ระบบหรือสั่งซื้อได้ หากคิดว่าเป็นความผิดพลาด กรุณาติดต่อร้านผ่านหน้าติดต่อเรา
                </p>
                <form action={signOut}>
                    <Button type="submit">ออกจากระบบ</Button>
                </form>
            </div>
        </main>
    );
}
