"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { orderGameTopup } from "@/app/actions/account";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";

type Pkg = { variant_id: string; name: string; price_satang: number; original_price_satang: number | null };

/**
 * ฟอร์มเติมเกม (หน้า /games/[slug])
 *   1) เลือกแพ็กเกจ  2) กรอก UID (+ เลือกเซิร์ฟเวอร์ / กรอก Zone)  3) ยืนยัน → จ่ายด้วยยอดเงินทันที
 * ส่ง → orderGameTopup (app/actions/account.ts) → API POST /game-topup/orders
 *   API ตรวจรูปแบบ UID ของเกม, ยอดเงิน, และกันกดซ้ำด้วย idempotency_key (เก็บไว้ใน ref จนกว่าสั่งสำเร็จ)
 * สำเร็จ → /games/orders/[id] (ติดตามสถานะเติม)
 */
export function GameTopupForm({
    game,
    signedIn,
    balanceSatang,
}: {
    game: {
        slug: string;
        name: string;
        live: boolean;
        servers: { value: string; name: string }[];
        needsServer: boolean;
        uidHint: string;
        packages: Pkg[];
    };
    signedIn: boolean;
    balanceSatang: number | null;
}) {
    const router = useRouter();
    const [pkg, setPkg] = useState<Pkg | null>(game.packages[0] ?? null);
    const [uid, setUid] = useState("");
    const [server, setServer] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();
    const key = useRef<string | null>(null);
    const freeServer = game.needsServer && game.servers.length === 0; // เช่น MLBB: UID + Zone ID
    const short = pkg && balanceSatang !== null && balanceSatang < pkg.price_satang;

    function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        if (!pkg) return;
        if (!uid.trim()) return setError("กรุณากรอก UID ผู้เล่น");
        if (game.needsServer && !server.trim())
            return setError(freeServer ? "กรุณากรอก Zone ID" : "กรุณาเลือกเซิร์ฟเวอร์");
        start(async () => {
            const serverName = game.servers.find((s) => s.value === server)?.name ?? server;
            const ok = await confirm({
                title: `เติม ${pkg.name}?`,
                description: `UID ${uid.trim()}${server ? ` · ${serverName}` : ""} · ${formatTHB(pkg.price_satang)} (หักจากยอดเงิน) — ตรวจ UID ให้ถูกต้อง เติมเข้าบัญชีผิดแล้วเรียกคืนไม่ได้`,
                confirmText: "ยืนยันเติมเกม",
            });
            if (!ok) return;
            key.current ??= crypto.randomUUID();
            const r = await orderGameTopup({
                variant_id: pkg.variant_id,
                player_uid: uid.trim(),
                ...(server.trim() ? { player_server: server.trim() } : {}),
                idempotency_key: key.current,
            });
            if (!r.ok) {
                // ข้อมูลผิด → สั่งใหม่ได้ด้วย key ใหม่ (คำสั่งซื้อเดิมถูกยกเลิกแล้ว)
                if (r.code !== "rate_limited") key.current = null;
                setError(r.message);
                toast.error(r.message);
                return;
            }
            key.current = null;
            toast.success("ชำระเงินแล้ว กำลังเติมเกมให้");
            router.push(`/games/orders/${r.data.order_id}`);
        });
    }

    if (game.packages.length === 0)
        return <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-muted-foreground">เกมนี้ยังไม่มีแพ็กเกจที่เปิดขาย</p>;

    return (
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <section className="space-y-3" aria-labelledby="pkg-title">
                <h2 id="pkg-title" className="text-lg font-medium">
                    1. เลือกแพ็กเกจ
                </h2>
                <div role="radiogroup" aria-labelledby="pkg-title" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {game.packages.map((p) => {
                        const on = pkg?.variant_id === p.variant_id;
                        return (
                            <button
                                key={p.variant_id}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => setPkg(p)}
                                className={cn(
                                    "flex min-h-24 flex-col justify-between rounded-2xl border bg-card p-3 text-left text-sm transition",
                                    on ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/50",
                                )}
                            >
                                <span className="line-clamp-3">{p.name}</span>
                                <span className="mt-2 font-semibold text-primary">{formatTHB(p.price_satang)}</span>
                            </button>
                        );
                    })}
                </div>
            </section>

            <aside className="space-y-4 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-24 lg:self-start">
                <h2 className="text-lg font-medium">2. ข้อมูลผู้เล่น</h2>
                <div className="space-y-1.5">
                    <Label htmlFor="uid">UID ผู้เล่น</Label>
                    <Input
                        id="uid"
                        inputMode="text"
                        autoComplete="off"
                        value={uid}
                        onChange={(e) => setUid(e.target.value)}
                        aria-describedby="uid-hint"
                        maxLength={60}
                    />
                    <p id="uid-hint" className="text-xs text-muted-foreground">
                        {game.uidHint}
                    </p>
                </div>
                {game.needsServer &&
                    (freeServer ? (
                        <div className="space-y-1.5">
                            <Label htmlFor="server">Zone ID</Label>
                            <Input id="server" value={server} onChange={(e) => setServer(e.target.value)} maxLength={60} />
                        </div>
                    ) : (
                        <div className="space-y-1.5">
                            <Label htmlFor="server">เซิร์ฟเวอร์</Label>
                            <select
                                id="server"
                                value={server}
                                onChange={(e) => setServer(e.target.value)}
                                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                            >
                                <option value="">เลือกเซิร์ฟเวอร์</option>
                                {game.servers.map((s) => (
                                    <option key={s.value} value={s.value}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ))}

                <dl className="space-y-1 border-t border-border pt-3 text-sm">
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">ยอดชำระ</dt>
                        <dd className="font-semibold">{pkg ? formatTHB(pkg.price_satang) : "-"}</dd>
                    </div>
                    {balanceSatang !== null && (
                        <div className="flex justify-between">
                            <dt className="text-muted-foreground">ยอดเงินในกระเป๋า</dt>
                            <dd className={short ? "text-destructive" : undefined}>{formatTHB(balanceSatang)}</dd>
                        </div>
                    )}
                </dl>
                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}

                {!game.live ? (
                    <p className="rounded-xl bg-pastel-peach px-3 py-2 text-sm text-warning">ระบบเติมเกมอัตโนมัติปิดชั่วคราว</p>
                ) : !signedIn ? (
                    <Link href={`/login?next=/games/${game.slug}`} className={cn(buttonVariants(), "w-full")}>
                        เข้าสู่ระบบเพื่อเติมเกม
                    </Link>
                ) : short ? (
                    <Link href="/topup" className={cn(buttonVariants(), "w-full")}>
                        ยอดเงินไม่พอ · เติมเงิน
                    </Link>
                ) : (
                    <Button type="submit" className="w-full" loading={pending} disabled={!pkg}>
                        เติมเกมเลย
                    </Button>
                )}
                <p className="text-xs text-muted-foreground">
                    ระบบส่งรายการให้ผู้ให้บริการทันที ปกติเข้าเกมภายใน 1–5 นาที · เติมไม่สำเร็จ คืนเงินเข้ากระเป๋าอัตโนมัติ
                </p>
            </aside>
        </form>
    );
}
