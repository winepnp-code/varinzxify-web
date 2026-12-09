"use client";

import { Gamepad2, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators";

type Game = {
    slug: string;
    name: string;
    image: { storage_path: string; alt: string | null } | null;
    from_satang: number | null;
    packages: number;
};

/**
 * รายชื่อเกมของช่องทางเติมเกม (หน้า /games) + ช่องค้นหาชื่อเกม
 * กดเกม → /games/[slug] (เลือกแพ็กเกจ + กรอก UID)
 */
export function GameGrid({ games }: { games: Game[] }) {
    const [q, setQ] = useState("");
    const shown = useMemo(() => {
        const t = q.trim().toLowerCase();
        return t ? games.filter((g) => g.name.toLowerCase().includes(t)) : games;
    }, [games, q]);

    return (
        <div className="space-y-5">
            <label className="relative block max-w-md">
                <span className="sr-only">ค้นหาเกม</span>
                <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเกม เช่น RoV, Free Fire" className="ps-9" />
            </label>
            {shown.length === 0 ? (
                <EmptyState title="ไม่พบเกมที่ค้นหา" hint="ลองพิมพ์ชื่อเกมให้สั้นลง" />
            ) : (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    {shown.map((g) => {
                        const src = publicImageUrl(g.image?.storage_path);
                        return (
                            <li key={g.slug}>
                                <Link
                                    href={`/games/${g.slug}`}
                                    className="group block h-full overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:shadow-lg"
                                >
                                    <div className="relative grid aspect-square place-items-center bg-pastel-lavender">
                                        {src ? (
                                            <Image src={src} alt={g.image?.alt ?? g.name} fill sizes="(min-width:1024px) 20vw, 50vw" className="object-cover" />
                                        ) : (
                                            <Gamepad2 aria-hidden="true" className="size-12 text-accent-foreground" />
                                        )}
                                    </div>
                                    <div className="space-y-0.5 p-3">
                                        <p className="line-clamp-2 font-medium group-hover:text-primary">{g.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {g.from_satang !== null ? `เริ่ม ${formatTHB(g.from_satang)}` : "ยังไม่มีแพ็กเกจ"} · {g.packages} แพ็กเกจ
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
