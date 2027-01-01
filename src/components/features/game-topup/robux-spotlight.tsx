import { ArrowRight, ShieldCheck, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { robuxShop } from "@/lib/robux-shop";
import { formatTHB } from "@/lib/validators/money";

import { appIconOf } from "./app-icons";

/**
 * แบนเนอร์ Robux ด้านล่างของหน้าแรก ต่อจากชั้นสินค้า (home-content.tsx, store-showcase.tsx)
 *   กดราคา → /games/robux?robux=<จำนวน> เลือกแพ็กเกจนั้นให้เลย · แพ็กเกจ/ราคาจาก lib/robux-shop.ts (ตั้งที่ /admin/robux)
 *   ยังไม่เปิดขาย = แสดงพร้อมป้าย "เร็ว ๆ นี้" (ซื้อไม่ได้) · ดึงข้อมูลไม่ได้ = ไม่แสดง (หน้าอื่นใช้งานได้ตามปกติ)
 */
export async function RobuxSpotlight({ className }: { className?: string }) {
    const shop = await robuxShop().catch(() => null);
    if (!shop) return null;
    // เกิน 4 แพ็กเกจ = เลือกกระจายตั้งแต่เล็กสุดถึงใหญ่สุด ให้เห็นช่วงราคา
    const all = shop.packages;
    const packs = all.length > 4 ? [0, 1, 2, 3].map((i) => all[Math.round((i * (all.length - 1)) / 3)]!) : all;
    return (
        <div className={className}>
            <section
                aria-labelledby="robux-spotlight"
                className="relative overflow-hidden rounded-3xl bg-primary bg-linear-to-br from-primary to-[color-mix(in_oklab,var(--primary)_72%,black)] p-4 text-primary-foreground shadow-lg sm:p-6"
            >
                <span aria-hidden="true" className="absolute -right-16 -top-20 size-64 rounded-full border-[2.5rem] border-primary-foreground/10" />
                <div className="relative grid gap-4 lg:grid-cols-[1fr_minmax(0,30rem)] lg:items-center lg:gap-8">
                    <div className="flex items-center gap-4">
                        <Image alt="" src={appIconOf("ROBLOX")!} width={256} height={256} className="size-16 shrink-0 rounded-2xl shadow-md sm:size-24" />
                        <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <h2 id="robux-spotlight" className="text-2xl font-semibold sm:text-4xl">เติม Robux</h2>
                                {shop.soon && <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold text-primary sm:text-sm">เร็ว ๆ นี้</span>}
                            </div>
                            <p className="text-sm sm:text-base">ส่งเข้าบัญชี Roblox ใช้แค่ชื่อผู้ใช้</p>
                            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm">
                                <li className="flex items-center gap-1"><Zap className="size-4" aria-hidden="true" />ส่งอัตโนมัติ</li>
                                <li className="flex items-center gap-1"><ShieldCheck className="size-4" aria-hidden="true" />ไม่ขอรหัสผ่าน</li>
                            </ul>
                        </div>
                    </div>
                    <div className="space-y-3">
                        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                            {packs.map((p) => (
                                <li key={p.variant_id}>
                                    <Link
                                        href={`/games/robux?robux=${p.robux}`}
                                        prefetch={false}
                                        className="flex min-h-12 flex-wrap items-center justify-between gap-x-2 rounded-2xl bg-card px-3 py-2 text-sm text-card-foreground transition hover:-translate-y-0.5 hover:shadow-md"
                                    >
                                        <span className="font-medium">{p.name}</span>
                                        <strong className="text-primary">{formatTHB(p.price_satang)}</strong>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Link
                            href="/games/robux"
                            prefetch={false}
                            className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary-foreground/50 px-4 text-sm font-semibold transition hover:bg-primary-foreground/10"
                        >
                            {all.length > packs.length || shop.soon ? `ดูครบ ${all.length} แพ็กเกจ` : "เติม Robux เลย"}
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
