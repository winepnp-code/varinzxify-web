import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { getBalance } from "@/lib/account-profile";
import { pairDealApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { demoMode } from "@/lib/data";
import { cn } from "@/lib/utils";

import { PairCard } from "./pair-card";

/**
 * แถว "ซื้อคู่ถูกกว่า" ← หน้าแรก (home-content.tsx, store-showcase.tsx) · หน้าสินค้า (เฉพาะคู่ที่มีแอปนั้น) · หน้าโปรโมชั่น
 *   ไม่มีคู่ / โหลดไม่ได้ / ฐานข้อมูลยังไม่ได้อัปเดต = ไม่แสดงอะไร ไม่กระทบหน้าอื่น
 */
export async function PairSection({ product, limit, more, narrow, className }: {
    /** id สินค้า: แสดงเฉพาะคู่ที่มีสินค้านี้ */
    product?: string;
    limit?: number;
    /** ลิงก์ "ดูทั้งหมด" เมื่อมีคู่มากกว่า limit */
    more?: string;
    /** วางในคอลัมน์แคบ (หน้าสินค้า) = เรียงลงมาทีละใบ */
    narrow?: boolean;
    className?: string;
}) {
    if (demoMode) return null;
    const deals = await pairDealApi.list(product).catch(() => []);
    if (!deals.length) return null;
    const actor = await getActor().catch(() => null);
    const balance = actor ? await getBalance() : null;
    const shown = deals.slice(0, limit);
    return (
        <section aria-labelledby="pair-heading" id="pairs" className={cn("min-w-0 scroll-mt-24", className)}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                    <h2 id="pair-heading" className="text-xl sm:text-2xl">ซื้อคู่ถูกกว่า</h2>
                    <p className="text-sm text-muted-foreground">ซื้อ 2 แอปพร้อมกัน ลดทันที ได้ครบทั้งคู่ในคำสั่งซื้อเดียว</p>
                </div>
                {more && deals.length > shown.length && (
                    <Link href={more} prefetch={false} className="flex items-center gap-1 text-sm font-medium text-primary">
                        ดูทั้งหมด <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                )}
            </div>
            <ul className={cn("grid gap-4", !narrow && "sm:grid-cols-2 xl:grid-cols-3")}>
                {shown.map((deal) => (
                    <li key={deal.id}>
                        <PairCard deal={deal} balance={balance} loggedIn={Boolean(actor)} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
