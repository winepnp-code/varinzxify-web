import { Music2 } from "lucide-react";
import Link from "next/link";

import { LineMelodyList } from "@/components/features/line-stickers/line-melody-list";
import { LinePreviewShop } from "@/components/features/line-stickers/line-preview-shop";
import { LineStickerShop } from "@/components/features/line-stickers/line-sticker-shop";
import { Button, buttonVariants } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { lineStickerApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";

export const metadata = { title: "สติกเกอร์ & ธีม LINE", alternates: { canonical: "/line-stickers" } };

const tabs = {
    home: "หน้าแรก", bestseller: "ขายดี", new: "มาใหม่", stickers: "สติกเกอร์",
    theme: "ธีมไลน์", emoji: "อิโมจิ", melody: "เมโลดี้",
} as const;
type Tab = keyof typeof tabs;

export default async function LineStickersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    await requireChannel("line-stickers");
    const { tab: requestedTab, q, page, item: selectedItem } = await searchParams;
    const query = typeof q === "string" ? q.trim().slice(0, 500) : "";
    const tab = typeof requestedTab === "string" && Object.hasOwn(tabs, requestedTab) ? requestedTab as Tab : query ? "stickers" : "home";
    const pageParam = typeof page === "string" ? page : undefined;
    const item = typeof selectedItem === "string" ? selectedItem : undefined;
    const kind = tab === "theme" || tab === "emoji" ? tab : null;
    const [preview, sticker, actor, melodies] = await Promise.all([
        kind ? lineStickerApi.previews(kind, query, pageParam, item) : null,
        !kind && tab !== "melody" ? lineStickerApi.catalog(query, pageParam, tab) : null,
        getActor(),
        tab === "melody" ? lineStickerApi.melodies(query, pageParam) : null,
    ]);
    const catalog = preview ?? sticker ?? melodies;
    const pageHref = (number: number) => {
        const params = new URLSearchParams({ tab });
        if (query) params.set("q", query);
        if (number > 1) params.set("page", String(number));
        return `/line-stickers?${params}`;
    };
    const searchTab = kind ?? (tab === "melody" ? "melody" : "stickers");
    const searchLabel = kind ? `ค้นหา${tabs[kind]}` : tab === "melody" ? "ค้นหาชื่อเพลง ศิลปิน หรือวางลิงก์ LINE MELODY" : "ค้นหาสติกเกอร์หรือวางลิงก์ LINE Store";

    return (
        <div className="container-page space-y-6 pb-14 pt-6">
            <header className="space-y-4 rounded-3xl border border-border bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-3xl sm:text-4xl">สติกเกอร์ & ธีม LINE</h1>
                    {catalog?.reseller && <span className="rounded-full bg-primary/8 px-3 py-1 text-sm font-medium text-primary">บัญชีตัวแทน</span>}
                </div>
                <nav aria-label="หมวดสติกเกอร์ & ธีม LINE" className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-muted/45 px-2">
                    {(Object.entries(tabs) as [Tab, string][]).map(([key, label]) => (
                        <Link key={key} href={key === "home" ? "/line-stickers" : `/line-stickers?tab=${key}`} prefetch={false}
                            aria-current={tab === key ? "page" : undefined}
                            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary sm:px-4">
                            {key === "melody" && <Music2 className="size-4" aria-hidden="true" />}{label}
                        </Link>
                    ))}
                </nav>
                <form action="/line-stickers" className="flex max-w-2xl flex-wrap gap-2 sm:flex-nowrap">
                    <input type="hidden" name="tab" value={searchTab} />
                    <SearchInput name="q" className="flex-1" label={searchLabel} placeholder={searchLabel}
                        maxLength={tab === "melody" ? 150 : 500} defaultValue={query} />
                    <Button type="submit" className="rounded-full px-6">ค้นหา</Button>
                </form>
            </header>
            {catalog && !melodies && !catalog.catalog_available && !catalog.products.length && (
                <p role="status" className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">โหลดแคตตาล็อกไม่สำเร็จ กรุณาลองใหม่</p>
            )}
            {sticker && (
                <LineStickerShop key={`${tab}:${query}:${sticker.page}`} products={sticker.products} signedIn={Boolean(actor)} reseller={sticker.reseller} query={query}
                    checkoutStatus={sticker.checkout_status} canManage={actor?.permissions.has("settings.manage") ?? false} />
            )}
            {kind && preview && <LinePreviewShop catalog={preview} kind={kind} item={item} baseHref={pageHref(preview.page)}
                signedIn={Boolean(actor)} reseller={actor?.roles.includes("reseller") ?? false} />}
            {melodies && <LineMelodyList catalog={melodies} searching={Boolean(query)} item={item} baseHref={pageHref(melodies.page)} signedIn={Boolean(actor)} />}
            {catalog && (catalog.page > 1 || catalog.has_more) && (
                <nav aria-label="หน้าแคตตาล็อก" className="flex items-center justify-center gap-3">
                    {catalog.page > 1 && <Link prefetch={false} className={buttonVariants({ variant: "outline" })} href={pageHref(catalog.page - 1)}>หน้าก่อน</Link>}
                    <span className="text-sm text-muted-foreground">หน้า {catalog.page}</span>
                    {catalog.has_more && <Link prefetch={false} className={buttonVariants({ variant: "outline" })} href={pageHref(catalog.page + 1)}>หน้าถัดไป</Link>}
                </nav>
            )}
        </div>
    );
}
