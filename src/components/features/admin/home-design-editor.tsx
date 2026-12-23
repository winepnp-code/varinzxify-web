"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { HomeMarketFields } from "@/components/features/admin/home-market-fields";
import { HomeTemplateGallery, templateName } from "@/components/features/admin/home-template-gallery";
import { Button } from "@/components/ui/button";
import { HOME_BLOCK_LABELS, resolveHomeDesign, type ResolvedHomeDesign } from "@/lib/home-design";
import type { ThemeValue } from "@/lib/theme";
import { cn } from "@/lib/utils";
import {
    HOME_DESIGN_BLOCKS,
    type HomeDesign,
    type HomeDesignBlock,
} from "@/lib/validators/home-design";

const colors = { primary: "สีหลัก", accent: "สีรอง", background: "พื้นหลัง" } as const;
const selectClass = "h-10 w-full rounded-lg border border-input bg-background px-2 text-sm";

export default function HomeDesignEditor({
    initial,
    theme,
    redirectLabel,
}: {
    initial: HomeDesign;
    theme: ThemeValue;
    redirectLabel?: string;
}) {
    const [published, setPublished] = useState(initial);
    const [selected, setSelected] = useState(initial.template);
    const [drafts, setDrafts] = useState<Partial<Record<HomeDesign["template"], HomeDesign>>>({
        [initial.template]: initial,
    });
    const [message, setMessage] = useState<{ text: string; error?: boolean }>();
    const [pending, start] = useTransition();
    const draft: HomeDesign = drafts[selected] ?? { template: selected };
    const resolved = draft.template === "original" ? null : resolveHomeDesign(draft, theme);
    const dirty = JSON.stringify(draft) !== JSON.stringify(published);

    function choose(template: HomeDesign["template"]) {
        setMessage(undefined);
        setSelected(template);
    }

    function setDraft(design: HomeDesign) {
        setDrafts((current) => ({ ...current, [design.template]: design }));
    }

    function update(change: Partial<Omit<ResolvedHomeDesign, "template">>) {
        if (draft.template === "original") return;
        setMessage(undefined);
        setDraft({ ...draft, ...change });
    }

    function move(block: HomeDesignBlock, direction: -1 | 1) {
        if (!resolved) return;
        const from = resolved.blocks.indexOf(block);
        const to = from + direction;
        if (from < 0 || to < 0 || to >= resolved.blocks.length) return;
        const blocks = [...resolved.blocks];
        [blocks[from], blocks[to]] = [blocks[to]!, blocks[from]!];
        update({ blocks });
    }

    function publish() {
        setMessage(undefined);
        start(async () => {
            const result = await saveSetting("home_design", draft);
            if (result.ok) setPublished(draft);
            setMessage(result.ok ? { text: "เผยแพร่รูปแบบหน้าแรกแล้ว" } : { text: result.message, error: true });
        });
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                <p className="text-sm">
                    เผยแพร่อยู่ <strong>{templateName(published.template)}</strong>
                </p>
                <div className="flex flex-wrap gap-3 text-sm text-primary">
                    <Link className="underline underline-offset-4" href="/admin/settings/home_text">
                        ตั้งค่ารูปแบบแบนเนอร์
                    </Link>
                    <Link className="underline underline-offset-4" href="/admin/r/banners">
                        จัดการภาพและลิงก์แบนเนอร์
                    </Link>
                    <Link className="underline underline-offset-4" href="/" target="_blank" rel="noopener noreferrer">
                        เปิดหน้าร้านจริง
                    </Link>
                </div>
            </div>
            {redirectLabel && (
                <p role="status" className="rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
                    หน้าแรกตั้งให้พาไปที่ {redirectLabel} ตอนนี้ลูกค้าจะเข้าช่องทางนั้นเมื่อเปิดหน้าแรก
                </p>
            )}
            <HomeTemplateGallery draft={draft} published={published.template} pending={pending} onChoose={choose} />

            {resolved && (
                <fieldset disabled={pending} className="grid gap-4 lg:grid-cols-2">
                    <legend className="mb-3 font-semibold">ปรับแต่งหน้าแรก</legend>
                    <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                        <div className="grid grid-cols-3 gap-3">
                            {(Object.keys(colors) as (keyof typeof colors)[]).map((key) => (
                                <label key={key} className="grid gap-1.5 text-sm">
                                    {colors[key]}
                                    <input
                                        type="color"
                                        value={resolved[key]}
                                        onChange={(event) => update({ [key]: event.target.value })}
                                        className="h-10 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                                    />
                                </label>
                            ))}
                        </div>
                        {/* สีหน้าแรก: ไม่ตั้ง = ตามธีมเว็บ (lib/home-design.ts resolveHomeDesign) · ตั้งแล้วกดปุ่มเพื่อกลับไปตามธีม */}
                        {draft.template !== "original" && (draft.primary || draft.accent || draft.background) ? (
                            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                หน้าแรกใช้สีของตัวเอง ไม่ตรงกับธีมเว็บ
                                <button
                                    type="button"
                                    className="font-medium text-primary underline underline-offset-4"
                                    onClick={() => update({ primary: undefined, accent: undefined, background: undefined })}
                                >
                                    ใช้สีตามธีมเว็บ
                                </button>
                            </p>
                        ) : (
                            <p className="text-xs text-muted-foreground">สีตามธีมเว็บ (เปลี่ยนได้ที่ ตั้งค่า → สี ฟอนต์ และธีม) · เลือกสีด้านบนถ้าอยากให้หน้าแรกต่างออกไป</p>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                            <label className="grid gap-1.5 text-sm">
                                ฟอนต์ไทย
                                <select
                                    className={selectClass}
                                    value={resolved.font}
                                    onChange={(event) =>
                                        update({ font: event.target.value as ResolvedHomeDesign["font"] })
                                    }
                                >
                                    <option value="store">ฟอนต์ของร้าน</option>
                                    <option value="prompt">Prompt</option>
                                    <option value="kanit">Kanit</option>
                                </select>
                            </label>
                            <label className="grid gap-1.5 text-sm">
                                การ์ดสินค้า
                                <select
                                    className={selectClass}
                                    value={resolved.card}
                                    onChange={(event) =>
                                        update({ card: event.target.value as ResolvedHomeDesign["card"] })
                                    }
                                >
                                    <option value="standard">{resolved.template === "showcase" || resolved.template === "market" ? "ไอคอนและปุ่มตะกร้า" : "มาตรฐาน"}</option>
                                    <option value="compact">ภาพข้างข้อความ</option>
                                    <option value="cover">ภาพปกเต็มกว้าง</option>
                                    <option value="purchase">ช่วงราคาและปุ่มซื้อสินค้า</option>
                                </select>
                            </label>
                            {/* จำนวนการ์ด "ดีลพิเศษวันนี้" → home_design.deals → home/store-showcase.tsx */}
                            <label className="grid gap-1.5 text-sm">
                                ดีลพิเศษวันนี้
                                <select
                                    className={selectClass}
                                    value={resolved.deals}
                                    onChange={(event) => update({ deals: Number(event.target.value) })}
                                >
                                    {[3, 4, 5, 6, 8, 10, 12, 15, 20].map((n) => (
                                        <option key={n} value={n}>
                                            {n} ช่อง
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                                setMessage(undefined);
                                setDraft({ template: resolved.template });
                            }}
                        >
                            คืนค่าตามเทมเพลต
                        </Button>
                    </div>
                    {resolved.template === "market" && draft.template !== "original" && (
                        <HomeMarketFields
                            // ข้อความใช้ค่าที่พิมพ์จริง (ว่างได้ = ใช้ข้อความเริ่มต้นตอนแสดงผล)
                            value={{
                                ...resolved,
                                signup_title: draft.signup_title ?? resolved.signup_title,
                                signup_text: draft.signup_text ?? resolved.signup_text,
                            }}
                            onChange={update}
                        />
                    )}
                    <div className="rounded-2xl border border-border bg-card p-4">
                        <p className="mb-2 text-sm font-semibold">เปิด ซ่อน และจัดลำดับบล็อก</p>
                        <ol className="divide-y divide-border">
                            {[
                                ...resolved.blocks,
                                ...HOME_DESIGN_BLOCKS.filter((block) => !resolved.blocks.includes(block)),
                            ].map((block) => {
                                const index = resolved.blocks.indexOf(block);
                                return (
                                    <li key={block} className="flex items-center justify-between gap-2 py-1">
                                        <label className="flex flex-1 items-center gap-2 text-sm">
                                            <input
                                                type="checkbox"
                                                className="size-4 accent-primary"
                                                checked={index >= 0}
                                                onChange={(event) =>
                                                    update({
                                                        blocks: event.target.checked
                                                            ? [...resolved.blocks, block]
                                                            : resolved.blocks.filter((item) => item !== block),
                                                    })
                                                }
                                            />
                                            {HOME_BLOCK_LABELS[block]}
                                        </label>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            aria-label={`เลื่อน${HOME_BLOCK_LABELS[block]}ขึ้น`}
                                            disabled={index <= 0}
                                            onClick={() => move(block, -1)}
                                        >
                                            <ArrowUp />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            aria-label={`เลื่อน${HOME_BLOCK_LABELS[block]}ลง`}
                                            disabled={index < 0 || index === resolved.blocks.length - 1}
                                            onClick={() => move(block, 1)}
                                        >
                                            <ArrowDown />
                                        </Button>
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                </fieldset>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <Button type="button" loading={pending} disabled={!dirty} onClick={publish}>
                    เผยแพร่
                </Button>
                {dirty && <p className="text-sm text-muted-foreground">มีการเปลี่ยนแปลงที่รอเผยแพร่</p>}
                {message && (
                    <p
                        role={message.error ? "alert" : "status"}
                        className={cn("text-sm", message.error && "text-destructive")}
                    >
                        {message.text}
                    </p>
                )}
            </div>
        </div>
    );
}
