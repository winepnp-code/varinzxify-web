"use client";

import { Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { BANNED_USERNAME_PARTS, RESERVED_USERNAMES, USERNAME_RULES } from "@/lib/validators/profile";

/**
 * กติกาชื่อผู้ใช้แบบ ✓/✗ สด + ปุ่มกางดู "คำต้องห้าม"
 * ใช้ในหน้าสมัคร (register-form.tsx) และการ์ดตั้งชื่อผู้ใช้ (account/username-setup.tsx)
 * กติกามาจาก USERNAME_RULES ใน lib/validators/profile.ts (ชุดเดียวกับฝั่ง API)
 */
export function UsernameRules({ value, id }: { value: string; id?: string }) {
    const v = value.trim().toLowerCase();
    return (
        <div id={id} className="flex flex-col gap-1.5 text-xs">
            <ul className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2" aria-label="กติกาชื่อผู้ใช้">
                {USERNAME_RULES.map((r) => {
                    const ok = v.length > 0 && r.ok(v);
                    const Icon = ok ? Check : X;
                    return (
                        <li
                            key={r.label}
                            className={cn(
                                "flex items-start gap-1.5",
                                !v ? "text-muted-foreground" : ok ? "text-success" : "text-destructive",
                            )}
                        >
                            <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                            <span>
                                {r.label}
                                <span className="sr-only">{!v ? "" : ok ? " (ผ่าน)" : " (ยังไม่ผ่าน)"}</span>
                            </span>
                        </li>
                    );
                })}
            </ul>
            <details className="text-muted-foreground">
                <summary className="w-fit cursor-pointer font-medium text-primary">ดูคำต้องห้าม</summary>
                <div className="mt-1.5 flex flex-col gap-1.5 rounded-xl bg-muted/50 p-3">
                    <p>
                        <b className="text-foreground">ห้ามมีคำเหล่านี้ปนอยู่ในชื่อ</b> (กันการแอบอ้างเป็นร้าน/ทีมงาน):{" "}
                        {BANNED_USERNAME_PARTS.join(", ")}
                    </p>
                    <p>
                        <b className="text-foreground">ห้ามใช้เป็นชื่อตรงตัว:</b> {RESERVED_USERNAMES.join(", ")}
                    </p>
                    <p>ตัวพิมพ์ใหญ่จะถูกเปลี่ยนเป็นตัวเล็กให้อัตโนมัติ · ห้ามเว้นวรรค ภาษาไทย หรือสัญลักษณ์อื่นนอกจาก _</p>
                </div>
            </details>
        </div>
    );
}
