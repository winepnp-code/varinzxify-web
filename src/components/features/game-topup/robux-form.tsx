"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { checkRobuxUser, orderRobux } from "@/app/actions/robux";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";

import { TokenArt } from "./provider-art";

type Pack = { variant_id: string; robux: number; name: string; price_satang: number; retail_satang: number };

/** ตรงกับ ROBLOX_NAME ใน varinzxify-api/src/modules/robux/robux.rules.ts */
/** ผลที่ยังไม่แน่ว่า API รับคำสั่งไปแล้วหรือไม่ (lib/api/client.ts · actions/result.ts) */
const UNSURE = new Set(["api_unreachable", "http_error", "internal_error", "rate_limited"]);
const NAME = /^[A-Za-z0-9_]{3,20}$/;

/**
 * ฟอร์มซื้อ Robux: เลือกแพ็กเกจ → กรอกชื่อผู้ใช้ → ตรวจกับ FluxGate → ยืนยัน → หักยอดเงิน
 * API ตรวจผู้รับซ้ำอีกครั้งก่อนหักเงิน และกันกดซ้ำด้วย idempotency_key
 */
export function RobuxForm({ live, packages, signedIn, balanceSatang, initial }: {
    live: boolean;
    packages: Pack[];
    signedIn: boolean;
    balanceSatang: number | null;
    /** จำนวน Robux ที่กดมาจากแบนเนอร์ (?robux=) · ไม่มี/ปิดขายแล้ว = แพ็กเกจแรก */
    initial?: number;
}) {
    const router = useRouter();
    const [pack, setPack] = useState(packages.find((p) => p.robux === initial) ?? packages[0]!);
    const [name, setName] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();
    // key กันจ่ายซ้ำ ผูกกับแพ็กเกจและชื่อผู้รับ (เปลี่ยนอย่างใดอย่างหนึ่ง = คำสั่งซื้อใหม่)
    const key = useRef<{ intent: string; id: string } | null>(null);
    const short = balanceSatang !== null && balanceSatang < pack.price_satang;

    function submit(event: React.FormEvent) {
        event.preventDefault();
        const username = name.trim();
        setError(null);
        if (!NAME.test(username)) return setError("กรอกชื่อผู้ใช้ Roblox (a-z 0-9 _ ยาว 3–20 ตัว) ไม่ใช่ชื่อที่แสดง");
        start(async () => {
            const check = await checkRobuxUser({ variant_id: pack.variant_id, username });
            if (!check.ok) return setError(check.message);
            if (!check.data.eligible) return setError(check.data.message);
            const ok = await confirm({
                title: `ส่ง ${pack.name}?`,
                description: `ส่งให้ ${username} · ${formatTHB(pack.price_satang)} (หักจากยอดเงิน) — ตรวจชื่อให้ถูก ส่งผิดบัญชีแล้วเรียกคืนไม่ได้`,
                confirmText: "ยืนยันและจ่าย",
            });
            if (!ok) return;
            const intent = `${pack.variant_id}:${username.toLowerCase()}`;
            if (key.current?.intent !== intent) key.current = { intent, id: crypto.randomUUID() };
            const result = await orderRobux({ variant_id: pack.variant_id, username, idempotency_key: key.current.id });
            if (!result.ok) {
                // ไม่รู้ว่าจ่ายไปแล้วหรือยัง (เน็ตหลุด/ระบบขัดข้อง) = ใช้ key เดิม กดใหม่ได้คำสั่งซื้อเดิม ไม่หักซ้ำ
                if (!UNSURE.has(result.code)) key.current = null;
                setError(result.message);
                return;
            }
            key.current = null;
            toast.success("ชำระเงินแล้ว กำลังส่ง Robux");
            router.push(`/games/orders/${result.data.order_id}`);
        });
    }

    return (
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <section className="space-y-3" aria-labelledby="pack-title">
                <h2 id="pack-title" className="text-lg font-medium">1. เลือกจำนวน Robux</h2>
                {packages.some((p) => p.price_satang < p.retail_satang) && <p className="text-sm text-primary">แสดงราคาส่งสำหรับตัวแทน</p>}
                <div role="radiogroup" aria-labelledby="pack-title" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {packages.map((p) => (
                        <button
                            key={p.variant_id}
                            type="button"
                            role="radio"
                            aria-checked={p.variant_id === pack.variant_id}
                            disabled={pending}
                            onClick={() => setPack(p)}
                            className={cn(
                                "flex min-h-24 flex-col justify-between rounded-2xl border bg-card p-3 text-left text-sm transition",
                                p.variant_id === pack.variant_id ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/50",
                            )}
                        >
                            <TokenArt name="coin" />
                            <span>{p.name}</span>
                            <span className="mt-2 font-semibold text-primary">
                                {formatTHB(p.price_satang)}
                                {/* ตัวแทน: ราคาส่ง + ราคาปลีกขีดฆ่า */}
                                {p.price_satang < p.retail_satang && <del className="ml-1.5 text-xs font-normal text-muted-foreground">{formatTHB(p.retail_satang)}</del>}
                            </span>
                        </button>
                    ))}
                </div>
            </section>

            <aside className="space-y-4 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-24 lg:self-start">
                <h2 className="text-lg font-medium">2. บัญชีที่รับ</h2>
                <div className="space-y-1.5">
                    <Label htmlFor="roblox-name">ชื่อผู้ใช้ Roblox</Label>
                    <Input id="roblox-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off"
                        autoCapitalize="none" spellCheck={false} maxLength={20} disabled={pending} aria-describedby="roblox-hint" />
                    <p id="roblox-hint" className="text-xs text-muted-foreground">ชื่อที่ขึ้นต้นด้วย @ ในโปรไฟล์ (ไม่ต้องใส่ @) ร้านไม่ขอรหัสผ่าน Roblox</p>
                </div>
                <dl className="space-y-1 border-t border-border pt-3 text-sm">
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">ยอดชำระ</dt>
                        <dd className="font-semibold">{formatTHB(pack.price_satang)}</dd>
                    </div>
                    {balanceSatang !== null && (
                        <div className="flex justify-between">
                            <dt className="text-muted-foreground">ยอดเงินในกระเป๋า</dt>
                            <dd className={short ? "text-destructive" : undefined}>{formatTHB(balanceSatang)}</dd>
                        </div>
                    )}
                </dl>
                <p className="text-xs text-muted-foreground">รายการนี้ไม่ร่วมส่วนลดสมาชิก VIP และคูปอง</p>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                {!live ? (
                    <p className="rounded-xl bg-pastel-peach px-3 py-2 text-sm text-warning">เปิดให้สั่งเร็ว ๆ นี้</p>
                ) : !signedIn ? (
                    <Link href="/login?next=/games/robux" className={cn(buttonVariants(), "w-full")}>เข้าสู่ระบบเพื่อสั่งซื้อ</Link>
                ) : short ? (
                    <Link href="/topup" className={cn(buttonVariants(), "w-full")}>ยอดเงินไม่พอ · เติมเงิน</Link>
                ) : (
                    <Button type="submit" className="w-full" loading={pending}>ตรวจชื่อและสั่งซื้อ</Button>
                )}
                <p className="text-xs text-muted-foreground">ส่งไม่สำเร็จ คืนเงินเข้ากระเป๋าอัตโนมัติ</p>
            </aside>
        </form>
    );
}
