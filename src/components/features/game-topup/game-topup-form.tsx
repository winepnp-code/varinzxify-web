"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { orderGameTopup } from "@/app/actions/account";
import { PayMethodPicker, usePayMethod } from "@/components/features/scan-pay/pay-method";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { groupPacks } from "@/lib/topup-packs";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

import { PackPicker } from "./pack-picker";
import { TokenArt } from "./provider-art";
type Pkg = {face_satang?:number; variant_id: string; name: string; price_satang: number; original_price_satang: number | null };

/** ช่องที่ลูกค้าต้องกรอก (มาจาก API game().input): uid = เกม · phone = เติมเงินมือถือ · none = บัตร */
export type TopupInput = "uid" | "phone" | "none";

// ข้อความของแต่ละประเภท (หน้า /games, /mobile, /cards ใช้ฟอร์มเดียวกัน)
const TEXT = {
    uid: {
        step2: "2. ข้อมูลผู้เล่น",
        button: "เติมเกมเลย",
        confirm: "ยืนยันเติมเกม",
        warn: "ตรวจ UID ให้ถูกต้อง เติมเข้าบัญชีผิดแล้วเรียกคืนไม่ได้",
        done: "ชำระเงินแล้ว กำลังเติมเกมให้",
        footer: "ระบบส่งรายการให้ผู้ให้บริการทันที ปกติเข้าเกมภายใน 1–5 นาที · เติมไม่สำเร็จ คืนเงินเข้ากระเป๋าอัตโนมัติ",
    },
    phone: {
        step2: "2. เบอร์ที่จะเติม",
        button: "เติมเงินเลย",
        confirm: "ยืนยันเติมเงิน",
        warn: "ตรวจเบอร์ให้ถูกต้อง เติมผิดเบอร์แล้วเรียกคืนไม่ได้",
        done: "ชำระเงินแล้ว กำลังเติมเงินให้",
        footer: "ปกติเงินเข้าภายใน 1–5 นาที · เติมไม่สำเร็จ คืนเงินเข้ากระเป๋าอัตโนมัติ",
    },
    none: {
        step2: "2. สรุปรายการ",
        button: "ซื้อบัตรเลย",
        confirm: "ยืนยันซื้อบัตร",
        warn: "รับรหัสบัตรได้ที่หน้าคำสั่งซื้อหลังระบบออกบัตรสำเร็จ",
        done: "ชำระเงินแล้ว กำลังออกบัตรให้",
        footer: "ปกติได้รหัสบัตรภายใน 1–5 นาที ดูได้ที่ประวัติคำสั่งซื้อ · ออกบัตรไม่สำเร็จ คืนเงินเข้ากระเป๋าอัตโนมัติ",
    },
} as const;

/** เบอร์มือถือไทย 10 หลัก (ตรงกับที่ API ตรวจใน game-topup.rules.ts assertPlayerRef) */
const phoneDigits = (v: string) => v.replace(/[\s-]/g, "");
const PHONE = /^0\d{9}$/;

/**
 * ฟอร์มเติมเกม / เติมเงินมือถือ / ซื้อบัตร (หน้า /games/[slug], /mobile/[slug], /cards/[slug])
 *   1) เลือกแพ็กเกจ  2) กรอก UID (+ เซิร์ฟเวอร์) หรือเบอร์ หรือไม่ต้องกรอก (บัตร)  3) ยืนยัน → จ่ายด้วยยอดเงินทันที
 * ส่ง → orderGameTopup (app/actions/account.ts) → API POST /game-topup/orders
 *   API ตรวจรูปแบบ UID/เบอร์, ยอดเงิน, และกันกดซ้ำด้วย idempotency_key (เก็บไว้ใน ref จนกว่าสั่งสำเร็จ)
 * สำเร็จ → /games/orders/[id] (ติดตามสถานะ · บัตรมีลิงก์ไปดูรหัส)
 */
export function GameTopupForm({
    game,
    signedIn,
    balanceSatang,
    basePath = "/games",
}: {
    game: {
        slug: string;
        name: string;
        live: boolean;
        input?: TopupInput;
        servers: { value: string; name: string }[];
        needsServer: boolean;
        uidHint: string;
        /** ทีมงานเติมให้ผ่านเซลล์ (ไม่อัตโนมัติ) → ไม่บอกเวลา 1–5 นาที */
        byStaff?: boolean;
        packages: Pkg[];
    };
    signedIn: boolean;
    balanceSatang: number | null;
    basePath?: string;
}) {
    const router = useRouter();
    const input = game.input ?? "uid";
    const t = TEXT[input];
    // เรียงราคาน้อยไปมาก · แพ็กเกจ "0 บาท" ของ wePAY (เกมที่ยังไม่มีเรทจริง) ไม่แสดง
    const packages = game.packages.filter((p) => p.price_satang >= 100).sort((a, b) => a.price_satang - b.price_satang);
    // แพ็กเกจแรกที่เลือกไว้ให้ = ใบแรกที่เห็นบนจอ (เกมจัดกลุ่มก่อน จึงไม่ใช่ใบถูกสุดเสมอไป)
    const [pkg, setPkg] = useState<Pkg | null>((input === "uid" ? groupPacks(packages)[0]?.packs[0] : packages[0]) ?? null);
    const [uid, setUid] = useState("");
    const [server, setServer] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();
    const key = useRef<string | null>(null);
    const freeServer = game.needsServer && game.servers.length === 0; // เช่น MLBB: UID + Zone ID
    const pay = usePayMethod({ total: pkg?.price_satang ?? null, balance: signedIn ? balanceSatang : null });
    const { short } = pay;

    function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        if (!pkg) return;
        if (input === "uid" && !uid.trim()) return setError("กรุณากรอก UID ผู้เล่น");
        if (input === "phone" && !PHONE.test(phoneDigits(uid)))
            return setError("กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 0");
        if (input === "uid" && game.needsServer && !server.trim())
            return setError(freeServer ? "กรุณากรอก Zone ID" : "กรุณาเลือกเซิร์ฟเวอร์");
        start(async () => {
            const serverName = game.servers.find((s) => s.value === server)?.name ?? server;
            const who =
                input === "phone"
                    ? `เบอร์ ${phoneDigits(uid)} · `
                    : input === "uid"
                      ? `UID ${uid.trim()}${server ? ` · ${serverName}` : ""} · `
                      : "";
            const ok = await confirm({
                title: input === "none" ? `ซื้อ ${pkg.name}?` : `เติม ${pkg.name}?`,
                description: `${who}${formatTHB(pkg.price_satang)} (${pay.method === "scan" ? "สแกนจ่ายพร้อมเพย์" : "หักจากยอดเงิน"}) — ${t.warn}`,
                confirmText: t.confirm,
            });
            if (!ok) return;
            const order = {
                variant_id: pkg.variant_id,
                // บัตรไม่ต้องส่ง (API ใส่ให้เอง) · มือถือส่งเลขล้วน
                ...(input === "uid" ? { player_uid: uid.trim() } : {}),
                ...(input === "phone" ? { player_uid: phoneDigits(uid) } : {}),
                ...(input === "uid" && server.trim() ? { player_server: server.trim() } : {}),
            };
            if (pay.method === "scan") {
                const problem = await pay.scan("game", order);
                if (problem) setError(problem);
                return;
            }
            key.current ??= crypto.randomUUID();
            const r = await orderGameTopup({ ...order, idempotency_key: key.current });
            if (!r.ok) {
                // ข้อมูลผิด → สั่งใหม่ได้ด้วย key ใหม่ (คำสั่งซื้อเดิมถูกยกเลิกแล้ว)
                if (r.code !== "rate_limited") key.current = null;
                setError(r.message);
                toast.error(r.message);
                return;
            }
            key.current = null;
            toast.success(t.done);
            celebrate("purchase", r.data.order_id);
            router.push(`/games/orders/${r.data.order_id}`);
        });
    }

    if (packages.length === 0)
        return (
            <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-muted-foreground">
                รายการนี้ยังไม่มีแพ็กเกจที่เปิดขาย
            </p>
        );

    return (
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <section className="space-y-3" aria-labelledby="pkg-title">
                <h2 id="pkg-title" className="text-lg font-medium">
                    1. เลือกแพ็กเกจ
                </h2>
                {input === "uid" ? (
                    <PackPicker packages={packages} value={pkg?.variant_id} labelledBy="pkg-title" disabled={pending}
                        onSelect={(id) => setPkg(packages.find((p) => p.variant_id === id) ?? null)} />
                ) : (
                <div role="radiogroup" aria-labelledby="pkg-title" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {packages.map((p) => {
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
                                    on
                                        ? "border-primary ring-2 ring-primary/30"
                                        : "border-border hover:border-primary/50",
                                )}
                            >
                                {input === "none" && <TokenArt name="gift" />}
                                {input==="phone" && !!p.face_satang && <strong className="mb-1 block text-lg">{formatTHB(p.face_satang)}</strong>}
                                <span className="line-clamp-3">{p.name}</span>
                                <span className="mt-2 font-semibold text-primary">{input==="phone"?"จ่าย ":""}{formatTHB(p.price_satang)}</span>
                            </button>
                        );
                    })}
                </div>
                )}
            </section>

            <aside className="space-y-4 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-24 lg:self-start">
                <h2 className="text-lg font-medium">{t.step2}</h2>
                {input !== "none" && (
                    <div className="space-y-1.5">
                        <Label htmlFor="uid">{input === "phone" ? "เบอร์มือถือ" : "UID ผู้เล่น"}</Label>
                        <Input
                            id="uid"
                            inputMode={input === "phone" ? "tel" : "text"}
                            type={input === "phone" ? "tel" : "text"}
                            autoComplete={input === "phone" ? "tel-national" : "off"}
                            placeholder={input === "phone" ? "08x-xxx-xxxx" : undefined}
                            value={uid}
                            onChange={(e) => setUid(e.target.value)}
                            aria-describedby="uid-hint"
                            maxLength={input === "phone" ? 14 : 60}
                        />
                        <p id="uid-hint" className="text-xs text-muted-foreground">
                            {game.uidHint}
                        </p>
                    </div>
                )}
                {input === "uid" &&
                    game.needsServer &&
                    (freeServer ? (
                        <div className="space-y-1.5">
                            <Label htmlFor="server">Zone ID</Label>
                            <Input
                                id="server"
                                value={server}
                                onChange={(e) => setServer(e.target.value)}
                                maxLength={60}
                            />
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
                    {pkg && (
                        <div className="flex justify-between gap-3">
                            <dt className="shrink-0 text-muted-foreground">แพ็กเกจ</dt>
                            <dd className="text-right">{pkg.name}</dd>
                        </div>
                    )}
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
                {/* งด VIP ทุกประเภท (เกม มือถือ บัตร) → place_order (migration 20270120000000_vip_scope.sql) */}
                <p className="text-xs text-muted-foreground">รายการนี้ไม่ร่วมส่วนลดสมาชิก VIP</p>
                {game.live && signedIn && <PayMethodPicker pay={pay} disabled={pending} />}
                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}

                {!game.live ? (
                    <p className="rounded-xl bg-pastel-peach px-3 py-2 text-sm text-warning">เปิดให้สั่งเร็ว ๆ นี้</p>
                ) : !signedIn ? (
                    <Link href={`/login?next=${basePath}/${game.slug}`} className={cn(buttonVariants(), "w-full")}>
                        เข้าสู่ระบบเพื่อสั่งซื้อ
                    </Link>
                ) : short && pay.method === "wallet" ? (
                    <Link href="/topup" className={cn(buttonVariants(), "w-full")}>
                        ยอดเงินไม่พอ · เติมเงิน
                    </Link>
                ) : (
                    <Button type="submit" className="w-full" loading={pending} disabled={!pkg}>
                        {pay.method === "scan" ? "สร้าง QR สแกนจ่าย" : t.button}
                    </Button>
                )}
                <p className="text-xs text-muted-foreground">
                    {game.byStaff ? "ทีมงานเติมให้หลังชำระเงิน · เติมไม่สำเร็จ คืนเงินเข้ากระเป๋า" : t.footer}
                </p>
            </aside>
        </form>
    );
}
