"use client";

import { LayoutDashboard, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { isActive } from "@/lib/channels";
import type { NavSection } from "@/lib/store-nav";
import { cn } from "@/lib/utils";

/**
 * เมนูใน Drawer มือถือ แบบแถบข้าง: ไอคอน+ชื่อ แบ่งหมวด มีเส้นคั่น
 *   ← site-header.tsx (อยู่ใน MobileNav · กดลิงก์แล้ว Drawer ปิดเอง) · รายการเมนูมาจาก lib/store-nav.ts
 */
export function StoreDrawerNav({
    sections,
    signedIn,
    backOffice,
    footer,
}: {
    sections: NavSection[];
    signedIn: boolean;
    backOffice: boolean;
    footer?: ReactNode;
}) {
    const path = usePathname();
    const row = (href: string, label: string, icon: ReactNode, highlight = false) => {
        const active = isActive(path, href);
        return (
            <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                    "flex min-h-12 items-center gap-5 rounded-xl px-3 text-[15px] transition-colors hover:bg-muted",
                    highlight && "bg-primary/10 font-semibold text-primary hover:bg-primary/15",
                    active && "bg-muted font-semibold text-foreground",
                )}
            >
                {icon}
                <span className="truncate">{label}</span>
            </Link>
        );
    };

    return (
        <nav aria-label="เมนูหลัก (มือถือ)" className="flex flex-col pb-4">
            {backOffice && (
                <Link
                    href="/admin"
                    className="mb-2 flex min-h-12 items-center gap-5 rounded-xl border border-primary/30 bg-primary/10 px-3 font-semibold text-primary"
                >
                    <LayoutDashboard className="size-6 shrink-0" aria-hidden="true" />
                    จัดการหลังบ้าน
                </Link>
            )}
            {sections.map((s, i) => (
                <div key={s.key}>
                    {i > 0 && <hr className="my-3 border-border" />}
                    {/* ยังไม่ล็อกอิน → กล่องชวนเข้าสู่ระบบ (ถัดจากหมวดหลัก) */}
                    {i === 1 && !signedIn && <SignInBox />}
                    {s.title && <p className="px-3 pb-1 pt-1 text-base font-semibold">{s.title}</p>}
                    {s.items.map((it) =>
                        row(it.href, it.label, <AppIcon name={it.icon} className="size-6 shrink-0" />, it.highlight),
                    )}
                </div>
            ))}
            {footer && (
                <>
                    <hr className="my-3 border-border" />
                    {footer}
                </>
            )}
        </nav>
    );
}

function SignInBox() {
    return (
        <>
            <div className="flex flex-col items-start gap-3 px-3 py-1">
                <p className="text-sm leading-relaxed text-muted-foreground">
                    เข้าสู่ระบบเพื่อดูยอดเงิน คำสั่งซื้อ และสะสมดาว
                </p>
                <Link
                    href="/login?next=%2Faccount"
                    className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10"
                >
                    <UserRound className="size-5" aria-hidden="true" />
                    เข้าสู่ระบบ
                </Link>
            </div>
            <hr className="my-3 border-border" />
        </>
    );
}
