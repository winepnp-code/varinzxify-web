"use client";

import { CreditCard, Gamepad2, type LucideIcon, Receipt, Smartphone, Wifi } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { SearchInput } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators/money";

import {brandName, ProviderArt} from "./provider-art";
type Game = {
    company_id?: string;
    /** ลำดับที่แอดมินจัด (products.sort) */
    sort?: number;
    slug: string;
    name: string;
    image: { storage_path: string; alt: string | null } | null;
    from_satang: number | null;
    packages: number;
    /** โชว์ก่อนเปิดขาย (Robux) → ป้าย "เร็ว ๆ นี้" บนการ์ด */
    soon?: boolean;
};

// ไอคอน/คำค้นตัวอย่างของแต่ละหน้า: /games, /mobile, /cards, /bills
const KIND = {
    game: { icon: Gamepad2, search: "ค้นหาเกม", placeholder: "ค้นหาเกม เช่น RoV, Free Fire", empty: "ไม่พบเกมที่ค้นหา" },
    mobile: { icon: Smartphone, search: "ค้นหาค่าย", placeholder: "ค้นหาค่าย เช่น AIS, True, dtac", empty: "ไม่พบค่ายที่ค้นหา" },
    card: { icon: CreditCard, search: "ค้นหาบัตร", placeholder: "ค้นหาบัตร เช่น TrueMoney, Steam", empty: "ไม่พบบัตรที่ค้นหา" },
    bill: { icon: Receipt, search: "ค้นหาบิล", placeholder: "ค้นหาบิล เช่น การไฟฟ้า, 3BB, ทรู", empty: "ไม่พบบิลที่ค้นหา" },
} as const;

/** แพ็กเสริมของ wePAY รหัสค่ายลงท้าย -AOP เช่น 12CALL-AOP (เน็ต/โทร) · ไม่มี = เติมเงินเข้าเบอร์ */
const isAddon = (g: Game) => Boolean(g.company_id?.endsWith("-AOP"));

type Zone = { title?: string; hint?: string; icon: LucideIcon; unit: string; games: Game[] };

/** หน้า /mobile แยก 2 โซน (เติมเงิน / แพ็กเกจ) เรียงตามที่ร้านจัด (/admin/products) ถ้ายังไม่จัด = เรียงค่ายเหมือนกันทั้งสองโซน · หน้าอื่นเป็นโซนเดียวไม่มีหัวข้อ */
function zonesOf(games: Game[], kind: keyof typeof KIND): Zone[] {
    if (kind !== "mobile") return [{ icon: KIND[kind].icon, unit: "แพ็กเกจ", games }];
    const sorted = [...games].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || (a.company_id ?? "").localeCompare(b.company_id ?? ""));
    return [
        { title: "เติมเงินมือถือ", hint: "เติมยอดเงินเข้าเบอร์", icon: Smartphone, unit: "ยอด", games: sorted.filter((g) => !isAddon(g)) },
        { title: "แพ็กเกจ", hint: "แพ็กเสริมเน็ตและโทร", icon: Wifi, unit: "แพ็กเกจ", games: sorted.filter(isAddon) },
    ].filter((z) => z.games.length > 0);
}

/** การ์ดค่ายในโซน · กดแล้วไป <basePath>/[slug] */
function CardList({ games, basePath, unit, className }: { games: Game[]; basePath: string; unit: string; className: string }) {
    return (
        <ul className={`grid grid-cols-2 gap-4 ${className}`}>
            {games.map((g) => {
                const src = publicImageUrl(g.image?.storage_path);
                return (
                    <li key={g.slug}>
                        <Link
                            href={`${basePath}/${g.slug}`}
                            className="group block h-full overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:shadow-lg"
                        >
                            <div className="relative grid aspect-square place-items-center bg-pastel-lavender">
                                {src ? (
                                    <Image
                                        src={src}
                                        alt={g.image?.alt ?? g.name}
                                        fill
                                        sizes="(min-width:1024px) 20vw, 50vw"
                                        className="object-cover"
                                    />
                                ) : (
                                    <ProviderArt company={g.company_id} name={g.name}/>
                                )}
                                {g.soon && <span className="absolute left-2 top-2 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-primary shadow-sm">เร็ว ๆ นี้</span>}
                            </div>
                            <div className="space-y-0.5 p-3">
                                <p className="line-clamp-2 font-medium group-hover:text-primary">{g.name.replace(/^(เติมเงินมือถือ|เติมเกม)\s*/, "")}</p>
                                <p className="text-xs text-muted-foreground">
                                    {g.from_satang !== null ? `เริ่ม ${formatTHB(g.from_satang)}` : "ยังไม่มีแพ็กเกจ"}{" "}
                                    · {g.packages} {unit}
                                </p>
                            </div>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}

/**
 * รายชื่อค่ายของช่องทางเติมเกม (/games) · เติมเงินมือถือ (/mobile) · บัตร (/cards) + ช่องค้นหา
 * กดค่าย → <basePath>/[slug] (เลือกแพ็กเกจ + กรอก UID/เบอร์)
 */
export function GameGrid({
    games,
    kind = "game",
    basePath = "/games",
    focusSearch = false,
}: {
    games: Game[];
    kind?: keyof typeof KIND;
    basePath?: string;
    focusSearch?: boolean;
}) {
    const k = KIND[kind];

    const [q, setQ] = useState("");
    const searchInput = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (focusSearch) searchInput.current?.focus();
    }, [focusSearch]);
    const shown = useMemo(() => {
        const t = q.trim().toLowerCase();
        // ชื่อจาก wePAY เป็นภาษาไทย → หาจากชื่อแบรนด์อังกฤษด้วย (AIS, true, dtac)
        return t ? games.filter((g) => `${g.name} ${brandName(g.company_id)}`.toLowerCase().includes(t)) : games;
    }, [games, q]);
    const zones = zonesOf(shown, kind);

    return (
        <div className="space-y-5">
            <SearchInput
                label={k.search}
                ref={searchInput}
                id="catalog-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={k.placeholder}
            />
            {shown.length === 0 ? (
                <EmptyState title={games.length ? k.empty : "ยังไม่มีรายการเปิดขาย"} hint={games.length ? "ลองใช้คำค้นที่สั้นลง" : "กลับมาดูใหม่เร็ว ๆ นี้"} />
            ) : (
                zones.map((z) => (
                    <section key={z.title ?? "all"} aria-label={z.title} className="space-y-3">
                        {z.title && (
                            <header className="flex items-center gap-3 pt-2">
                                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                    <z.icon className="size-5" />
                                </span>
                                <div>
                                    <h2 className="text-xl">{z.title}</h2>
                                    <p className="text-sm text-muted-foreground">{z.hint}</p>
                                </div>
                            </header>
                        )}
                        {/* มือถือมี 4 ค่ายต่อโซน → 4 ช่องพอดีแถว */}
                        <CardList
                            games={z.games}
                            basePath={basePath}
                            unit={z.unit}
                            className={kind === "mobile" ? "sm:grid-cols-4" : "sm:grid-cols-3 lg:grid-cols-5"}
                        />
                    </section>
                ))
            )}
        </div>
    );
}
