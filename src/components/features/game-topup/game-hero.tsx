import Image from "next/image";

import { publicImageUrl } from "@/lib/storage-url";

import { appIconOf } from "./app-icons";
import { ProviderArt } from "./provider-art";

/** กรอบหัวหน้าเกม (/games/[slug], /games/robux) ใช้คู่กับ GameHeroArt */
export const GAME_HERO = "relative isolate my-5 flex items-center gap-4 overflow-hidden rounded-3xl border border-border bg-card p-4 sm:gap-5 sm:p-6";

type Cover = { storage_path: string; alt: string | null } | null;

/** พื้นหลังเบลอ + รูปเกม · รูปที่แอดมินอัปโหลดให้สินค้าชนะไอคอนเสมอ */
export function GameHeroArt({ company, name, image = null }: { company: string; name: string; image?: Cover }) {
    const src = publicImageUrl(image?.storage_path) ?? appIconOf(company);
    return (
        <>
            {src && <Image alt="" src={src} fill sizes="900px" className="-z-10 scale-125 object-cover opacity-25 blur-2xl" />}
            <span className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-2xl shadow-md sm:w-28">
                {src ? <Image alt={image?.alt ?? ""} src={src} fill sizes="112px" className="object-cover" /> : <ProviderArt company={company} name={name} />}
            </span>
        </>
    );
}

/** แบนเนอร์เล็กบนหน้า /games (เตี้ยกว่าแบนเนอร์หน้าแรก) · ไอคอนเกมมาจากเกมที่เปิดขายจริง สูงสุด 5 เกม */
export function GamesBanner({ companies, children }: { companies: string[]; children: React.ReactNode }) {
    const popular = ["ROBLOX", "ROV-M", "FREEFIRE", "MLBB", "PUBGM", "GENSHIN"];
    const icons = [...popular.filter((c) => companies.includes(c)), ...companies.filter((c) => !popular.includes(c))]
        .flatMap((c) => appIconOf(c) ?? [])
        .slice(0, 5);
    return (
        <header className="relative isolate my-4 flex items-center justify-between gap-4 overflow-hidden rounded-3xl bg-primary bg-linear-to-br from-primary to-[color-mix(in_oklab,var(--primary)_72%,black)] px-5 py-4 text-primary-foreground sm:px-8 sm:py-5">
            <span aria-hidden="true" className="absolute -right-12 -top-20 -z-10 size-56 rounded-full border-[2rem] border-primary-foreground/10" />
            <div className="min-w-0 space-y-1">{children}</div>
            <div aria-hidden="true" className="flex shrink-0 -space-x-4 sm:-space-x-3">
                {icons.map((src, i) => (
                    <Image key={src} alt="" src={src} width={160} height={160}
                        className={`size-14 rounded-2xl shadow-lg ring-2 ring-primary-foreground/70 sm:size-20 ${i % 2 ? "translate-y-1.5 rotate-6" : "-translate-y-1.5 -rotate-6"} ${i > 1 ? "hidden sm:block" : ""}`} />
                ))}
            </div>
        </header>
    );
}
