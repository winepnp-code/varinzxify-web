"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { AppIcon } from "@/components/ui/app-icon";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { availableChannels, CHANNELS, homeChannel, openChannels, type ChannelKey } from "@/lib/channels";
import type { getSettings } from "@/lib/data";
import { chipsToSave, DEFAULT_HEADER, homeChips, NAV_LINK_OPTIONS, navLinks } from "@/lib/nav-links";
import { AdminPreview } from "./admin-preview";
import { NavLinksPicker } from "./nav-links-picker";
import { cn } from "@/lib/utils";

type Value = { home?: ChannelKey; header_tabs?: string[]; home_chips?: string[] } & Partial<Record<ChannelKey, boolean>>;
type Features = Awaited<ReturnType<typeof getSettings>>["features"];

/**
 * หลังบ้าน → ช่องทางขาย / โหมดหน้าเว็บ (/admin/settings/channels)
 *   - สวิตช์เปิด/ปิดแต่ละช่องทาง (ร้านค้า เติมเงิน เติมเกม ฟอนต์)
 *   - เลือกโหมดที่เป็น "หน้าแรก" (คนเข้า / จะถูกพาไปหน้านั้น)
 *   - เลือก + เรียง แท็บหัวเว็บ และปุ่มลัดหน้าแรก (NavLinksPicker → lib/nav-links.ts)
 * บันทึก → saveSetting("channels") → API PUT /admin/settings/channels
 *   ตรวจด้วย settingSchemas.channels (varinzxify-api/src/modules/settings/dtos/settings.dto.ts)
 * รายชื่อช่องทางมาจาก lib/channels.ts (เพิ่มช่องทางใหม่ที่นั่น หน้านี้แสดงให้เอง)
 */
export default function ChannelsEditor({ value, walletOn, features, closed }: { value: Value; walletOn: boolean; features: Features; closed?: ChannelKey[] }) {
    const router = useRouter();
    // เว็บเช่า: ช่องทางที่เปิดเองไม่ได้ (wePAY) ไม่แสดง และถือว่าปิดเสมอ
    const channels = availableChannels({ closed_channels: closed });
    const isClosed = (id: string) => Boolean(closed?.some((key) => key === id));
    const initial = () => ({
        home: value.home ?? "shop",
        ...(Object.fromEntries(
            CHANNELS.map((c) => [c.key, !isClosed(c.key) && (typeof value[c.key] === "boolean" ? value[c.key] : c.defaultOn)]),
        ) as Record<ChannelKey, boolean>),
    });
    const [state, setState] = useState(initial);
    // แท็บหัวเว็บ / ปุ่มลัดหน้าแรก (ไม่เคยตั้ง = ค่าเริ่มต้นใน lib/nav-links.ts)
    const [header, setHeader] = useState(value.header_tabs ?? DEFAULT_HEADER);
    const [chips, setChips] = useState(homeChips(value.home_chips));
    const [pending, start] = useTransition();
    const dirty =
        JSON.stringify(state) !== JSON.stringify(initial()) ||
        JSON.stringify(header) !== JSON.stringify(value.header_tabs ?? DEFAULT_HEADER) ||
        JSON.stringify(chips) !== JSON.stringify(homeChips(value.home_chips));
    const noneOn = channels.every((c) => !state[c.key]);
    const home = state[state.home] ? state.home : "shop";
    const preview = { channels: { ...state, home }, features: { ...features, wallet: walletOn } } as Parameters<
        typeof openChannels
    >[0];
    // ลิงก์ที่ร้านเปิดอยู่จริงตามสวิตช์ด้านบน (ใช้ขึ้นป้าย "ปิดอยู่" ในตัวเลือก)
    const active = new Set(
        navLinks({ ...preview, channels: { ...preview.channels!, header_tabs: NAV_LINK_OPTIONS.map((l) => l.id) } }, "header").map(
            (l) => l.id,
        ),
    );
    const redirect = homeChannel(preview);

    return (
        <div className="flex flex-col gap-5">
            <ul className="grid gap-3 sm:grid-cols-2">
                {channels.map((c) => {
                    const on = state[c.key];
                    // เติมเงินใช้ระบบกระเป๋าเงิน: ปิดกระเป๋าเงินอยู่ = ช่องทางนี้ไม่แสดงแม้เปิดสวิตช์
                    const blocked = (c.key === "topup" || c.key === "line-stickers") && !walletOn;
                    const isHome = state.home === c.key;
                    return (
                        <li
                            key={c.key}
                            className={cn(
                                "flex h-full flex-col gap-3 rounded-xl border bg-card p-4 transition",
                                on && !blocked ? "border-primary/40" : "border-border opacity-80",
                            )}
                        >
                            <label className="flex cursor-pointer items-start gap-3">
                                <span
                                    className={cn(
                                        "grid size-10 shrink-0 place-items-center rounded-full",
                                        on ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                                    )}
                                >
                                    <AppIcon name={c.icon} className="size-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-medium">
                                        {c.label} <span className="text-xs text-muted-foreground">{c.href}</span>
                                    </span>
                                    <span className="block text-xs text-muted-foreground">{c.hint}</span>
                                    {blocked && (
                                        <span className="mt-1 block text-xs font-medium text-warning">
                                            ระบบกระเป๋าเงินปิดอยู่ ·{" "}
                                            <Link href="/admin/settings/features" className="underline">
                                                เปิดที่นี่
                                            </Link>
                                        </span>
                                    )}
                                </span>
                                <input
                                    type="checkbox"
                                    role="switch"
                                    aria-label={`เปิดช่องทาง${c.label}`}
                                    checked={on}
                                    onChange={(e) => setState((s) => ({ ...s, [c.key]: e.target.checked }))}
                                    className="peer sr-only"
                                />
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "relative mt-1 h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
                                        on ? "bg-primary" : "bg-muted-foreground/30",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                                            on ? "left-[1.375rem]" : "left-0.5",
                                        )}
                                    />
                                </span>
                            </label>
                            <label
                                className={cn(
                                    "flex items-center gap-2 border-t border-border pt-3 text-sm",
                                    on ? "cursor-pointer" : "cursor-not-allowed text-muted-foreground",
                                )}
                            >
                                <input
                                    type="radio"
                                    name="home"
                                    disabled={!on}
                                    checked={isHome}
                                    onChange={() => setState((s) => ({ ...s, home: c.key }))}
                                    className="accent-primary"
                                />
                                ใช้เป็นหน้าแรก
                                {isHome && <span className="ms-auto text-xs font-medium text-success">หน้าแรกตอนนี้</span>}
                            </label>
                        </li>
                    );
                })}
            </ul>
            <AdminPreview title="พรีวิวเมนูช่องทางและหน้าแรก">
                <p className="text-sm">
                    เมื่อเข้าเว็บ · <strong>{redirect ? redirect.label : "หน้าแรกของร้าน"}</strong> {redirect?.href}
                </p>
                <ul className="flex flex-wrap gap-2">
                    {openChannels(preview).map((channel) => (
                        <li key={channel.key} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm">
                            {channel.label}
                        </li>
                    ))}
                </ul>
            </AdminPreview>

            <NavLinksPicker
                closed={closed}
                title="แท็บบนหัวเว็บ (จอคอม)"
                hint="เรียงจากซ้ายไปขวา · จอแคบ แท็บท้ายๆ จะย้ายไปอยู่ในปุ่ม &quot;เพิ่มเติม&quot; เอง · ที่ไม่ได้เลือกยังอยู่ในปุ่มเพิ่มเติม/ช่วยเหลือ"
                value={header}
                onChange={setHeader}
                active={active}
                max={12}
            />
            <NavLinksPicker
                closed={closed}
                title="ปุ่มลัดใต้แบนเนอร์หน้าแรก (เทมเพลตร้านแน่น)"
                hint="ปุ่มไอคอนกลมแถวใต้แบนเนอร์ เรียงจากซ้ายไปขวา"
                value={chips}
                onChange={setChips}
                active={active}
                max={20}
            />

            <p className="text-sm text-muted-foreground">
                หน้าแรกเป็น &quot;ร้านค้า&quot; = หน้าแรกแบบเดิม (จัด Section ได้ที่{" "}
                <Link href="/admin/sections" className="text-primary hover:underline">
                    จัดหน้าแรก
                </Link>
                ) · เลือกช่องทางอื่น = คนเข้าหน้าแรกจะถูกพาไปหน้านั้นทันที · ถ้าช่องทางหน้าแรกถูกปิด ระบบกลับไปใช้หน้าร้านเอง ·
                {isClosed("games")
                    ? 'ให้สินค้าโผล่ในหน้าฟอนต์ ให้ตั้ง "ประเภท" ของสินค้าเป็น ฟอนต์'
                    : 'ให้สินค้าโผล่ในเติมเกม/ฟอนต์ ให้ตั้ง "ประเภท" ของสินค้าเป็น เกม หรือ ฟอนต์'}
            </p>

            <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/95 p-4 shadow-md backdrop-blur">
                <Button
                    type="button"
                    loading={pending}
                    disabled={!dirty || noneOn}
                    onClick={() =>
                        start(async () => {
                            // หน้าแรกที่เลือกถูกปิดไปแล้ว → บันทึกเป็นร้านค้าแทน
                            const r = await saveSetting("channels", { ...state, home, header_tabs: header, home_chips: chipsToSave(chips) });
                            toast.result(r, "บันทึกแล้ว — เมนูและหน้าแรกเปลี่ยนทันที");
                            if (r.ok) router.refresh();
                        })
                    }
                >
                    บันทึก
                </Button>
                {noneOn && <span className="text-sm text-destructive">ต้องเปิดอย่างน้อย 1 ช่องทาง</span>}
                <span className="ms-auto flex flex-wrap gap-3 text-sm">
                    <Link href="/admin/products" className="text-primary hover:underline">
                        จัดการสินค้า →
                    </Link>
                    <Link href="/admin/r/categories" className="text-primary hover:underline">
                        ประเภทหมวดหมู่ →
                    </Link>
                </span>
            </div>
        </div>
    );
}
