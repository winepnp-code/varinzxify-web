"use client";

import { CreditCard, Gamepad2, Receipt, Smartphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { SearchInput } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators";

import {brandName, ProviderArt} from "./provider-art";
type Game = {
    company_id?: string;
    slug: string;
    name: string;
    image: { storage_path: string; alt: string | null } | null;
    from_satang: number | null;
    packages: number;
};

// ไอคอน/คำค้นตัวอย่างของแต่ละหน้า: /games, /mobile, /cards, /bills
const KIND = {
    game: { icon: Gamepad2, search: "ค้นหาเกม", placeholder: "ค้นหาเกม เช่น RoV, Free Fire", empty: "ไม่พบเกมที่ค้นหา" },
    mobile: { icon: Smartphone, search: "ค้นหาค่าย", placeholder: "ค้นหาค่าย เช่น AIS, True, dtac", empty: "ไม่พบค่ายที่ค้นหา" },
    card: { icon: CreditCard, search: "ค้นหาบัตร", placeholder: "ค้นหาบัตร เช่น TrueMoney, Steam", empty: "ไม่พบบัตรที่ค้นหา" },
    bill: { icon: Receipt, search: "ค้นหาบิล", placeholder: "ค้นหาบิล เช่น การไฟฟ้า, 3BB, ทรู", empty: "ไม่พบบิลที่ค้นหา" },
} as const;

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
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    {shown.map((g) => {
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
                                    </div>
                                    <div className="space-y-0.5 p-3">
                                        <p className="line-clamp-2 font-medium group-hover:text-primary">{g.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {g.from_satang !== null ? `เริ่ม ${formatTHB(g.from_satang)}` : "ยังไม่มีแพ็กเกจ"}{" "}
                                            · {g.packages} แพ็กเกจ
                                        </p>
                                    </div>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
