"use client";

import { ArrowDown, ArrowUp, Monitor, Smartphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { HOME_BLOCK_LABELS, HOME_PRESETS, resolveHomeDesign, type ResolvedHomeDesign } from "@/lib/home-design";
import type { ThemeValue } from "@/lib/theme";
import { cn } from "@/lib/utils";
import {
    HOME_DESIGN_BLOCKS,
    HOME_TEMPLATES,
    type HomeDesign,
    type HomeDesignBlock,
} from "@/lib/validators/home-design";

const templateName = (template: HomeDesign["template"]) =>
    template === "original" ? "หน้าแรกแบบเดิม" : HOME_PRESETS[template].name;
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
    const [draft, setDraft] = useState<HomeDesign>(initial);
    const [message, setMessage] = useState<{ text: string; error?: boolean }>();
    const [pending, start] = useTransition();
    const resolved = draft.template === "original" ? null : resolveHomeDesign(draft, theme);
    const dirty = JSON.stringify(draft) !== JSON.stringify(published);

    function choose(template: HomeDesign["template"]) {
        setMessage(undefined);
        setDraft(template === published.template ? published : { template });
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
            <fieldset disabled={pending} className="space-y-3">
                <legend className="mb-3 font-semibold">เลือกเทมเพลต</legend>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                    {(["original", ...HOME_TEMPLATES] as const).map((template) => (
                        <label
                            key={template}
                            className={cn(
                                "relative flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border bg-card p-3 text-sm focus-within:ring-2 focus-within:ring-ring",
                                draft.template === template
                                    ? "border-primary ring-1 ring-primary"
                                    : "border-border hover:border-primary/60",
                            )}
                        >
                            <input
                                type="radio"
                                name="home-template"
                                className="sr-only"
                                checked={draft.template === template}
                                onChange={() => choose(template)}
                            />
                            <TemplateThumbnail template={template} theme={theme} />
                            <span className="font-semibold">{templateName(template)}</span>
                            <span className="text-xs text-muted-foreground">
                                {template === "original"
                                    ? "ใช้ลำดับ Section เดิมของร้าน"
                                    : HOME_PRESETS[template].description}
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>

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
                                    <option value="standard">มาตรฐาน</option>
                                    <option value="compact">ภาพข้างข้อความ</option>
                                    <option value="cover">ภาพปกเต็มกว้าง</option>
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
            <DesignPreview draft={draft} />
        </div>
    );
}

function TemplateThumbnail({ template, theme }: { template: HomeDesign["template"]; theme: ThemeValue }) {
    if (template !== "original") {
        return <Image src={`/home-designs/${template}-preview.webp`} alt="" width={280} height={420}
            className="aspect-3/2 w-full rounded-md border border-border object-cover object-top" />;
    }
    const preset = theme;
    return (
        <span
            aria-hidden="true"
            className="flex aspect-3/2 w-full flex-col gap-1 overflow-hidden rounded-md border border-border p-1.5"
            style={{ backgroundColor: preset.background }}
        >
            <span className="h-1.5 shrink-0 rounded-sm opacity-50" style={{ backgroundColor: preset.primary }} />
            <span className="h-1/3 shrink-0 rounded-sm opacity-50" style={{ backgroundColor: preset.accent }} />
            <span className="flex min-h-0 flex-1 gap-1">
                <span className="grid min-w-0 flex-1 grid-cols-3 grid-rows-2 gap-1">
                    {Array.from({ length: 6 }, (_, i) => (
                        <span
                            key={i}
                            className="rounded-sm opacity-40"
                            style={{ background: i % 2 ? preset.accent : preset.primary }}
                        />
                    ))}
                </span>
            </span>
        </span>
    );
}

function DesignPreview({ draft }: { draft: HomeDesign }) {
    const [mobile, setMobile] = useState(false);
    const encoded = encodeURIComponent(JSON.stringify(draft));
    const [preview, setPreview] = useState(encoded);
    const [loaded, setLoaded] = useState<string>();
    useEffect(() => {
        const timer = window.setTimeout(() => setPreview(encoded), 300);
        return () => window.clearTimeout(timer);
    }, [encoded]);

    return (
        <section aria-label="พรีวิวหน้าแรก" className="space-y-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">พรีวิวหน้าแรก</h2>
                <div className="flex gap-2" role="group" aria-label="ขนาดหน้าจอ">
                    <Button
                        type="button"
                        size="sm"
                        variant={!mobile ? "soft" : "ghost"}
                        aria-pressed={!mobile}
                        onClick={() => setMobile(false)}
                    >
                        <Monitor /> เดสก์ท็อป
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={mobile ? "soft" : "ghost"}
                        aria-pressed={mobile}
                        onClick={() => setMobile(true)}
                    >
                        <Smartphone /> มือถือ
                    </Button>
                </div>
            </div>
            <div
                className="overflow-x-auto rounded-xl border border-border bg-muted"
                aria-busy={loaded !== preview || preview !== encoded}
            >
                <iframe
                    key={preview}
                    title="ตัวอย่างหน้าร้าน"
                    src={`/home-design-preview?design=${preview}`}
                    sandbox="allow-same-origin allow-scripts"
                    referrerPolicy="no-referrer"
                    onLoad={() => setLoaded(preview)}
                    className={cn(
                        "mx-auto block h-[min(75vh,760px)] border-0 bg-background",
                        mobile ? "w-full max-w-[390px]" : "w-full min-w-[1080px]",
                    )}
                />
            </div>
        </section>
    );
}
