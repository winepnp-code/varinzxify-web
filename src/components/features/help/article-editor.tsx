"use client";

import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";

import { deleteHelpArticle, saveHelpArticle } from "@/app/actions/help";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import type { GuideAudience, HelpBlock } from "@/content/guides/types";
import { TOPICS } from "@/content/guides/topics";
import type { helpApi } from "@/lib/api/endpoints";

import GuideBlocks from "./guide-blocks";

type Article = Awaited<ReturnType<typeof helpApi.get>>;
type BlockType = HelpBlock["type"];

/** ชนิดส่วนที่เพิ่มได้ (ต้องตรงกับ helpBlock ใน varinzxify-api/src/modules/help/dtos/help.dto.ts) */
const BLOCK_TYPES: { type: BlockType; label: string }[] = [
    { type: "step", label: "ขั้นตอน" },
    { type: "text", label: "ข้อความ" },
    { type: "tip", label: "เคล็ดลับ" },
    { type: "warning", label: "ข้อควรระวัง" },
    { type: "info", label: "ข้อมูลเพิ่มเติม" },
    { type: "faq", label: "คำถาม-คำตอบ" },
];

/** แปลงชนิดส่วน โดยเก็บข้อความเดิมไว้ */
function convert(block: HelpBlock, type: BlockType): HelpBlock {
    const text = block.type === "faq" ? block.q : block.text;
    if (type === "faq") return { type, q: text, a: block.type === "faq" ? block.a : "" };
    if (type === "step")
        return { type, text, ...(block.type === "step" ? { href: block.href, target: block.target } : {}) };
    return { type, text };
}

/** ส่วนที่ยังไม่ได้กรอกไม่แสดงในตัวอย่าง (API จะปฏิเสธถ้าบันทึกทั้งที่ว่าง) */
const filled = (b: HelpBlock) => (b.type === "faq" ? b.q.trim() && b.a.trim() : b.text.trim());

/**
 * ตัวเขียนบทความคู่มือของร้าน (หน้า app/admin/help/articles/[id])
 * ซ้าย = ข้อมูลบทความ + ส่วนเนื้อหาเรียงลำดับได้ · ขวา = ตัวอย่างหน้าตาจริง (GuideBlocks)
 * บันทึกผ่าน app/actions/help.ts → API /admin/help/articles
 */
export default function ArticleEditor({ article }: { article: Article | null }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [title, setTitle] = useState(article?.title ?? "");
    const [slug, setSlug] = useState(article?.slug ?? "");
    const [audience, setAudience] = useState<GuideAudience>(article?.audience ?? "customer");
    const [topic, setTopic] = useState(article?.topic ?? TOPICS.customer[0]!.key);
    const [summary, setSummary] = useState(article?.summary ?? "");
    const [keywords, setKeywords] = useState((article?.keywords ?? []).join(", "));
    const [published, setPublished] = useState(article?.status === "published");
    const [sort, setSort] = useState(article?.sort ?? 0);
    const [blocks, setBlocks] = useState<HelpBlock[]>(article?.blocks ?? [{ type: "step", text: "" }]);

    const update = (i: number, block: HelpBlock) => setBlocks((all) => all.map((b, j) => (j === i ? block : b)));
    const move = (i: number, delta: number) =>
        setBlocks((all) => {
            const next = [...all];
            const [item] = next.splice(i, 1);
            next.splice(i + delta, 0, item!);
            return next;
        });
    const remove = (i: number) => setBlocks((all) => all.filter((_, j) => j !== i));
    const add = (type: BlockType) => setBlocks((all) => [...all, convert({ type: "text", text: "" }, type)]);

    function save() {
        startTransition(async () => {
            const res = await saveHelpArticle(article?.id ?? null, {
                slug: slug.trim(),
                audience,
                topic,
                title,
                summary,
                keywords: keywords
                    .split(",")
                    .map((k) => k.trim())
                    .filter(Boolean),
                // ล้างลิงก์/ชื่อจุดที่ว่าง ไม่ให้ API มองว่ารูปแบบผิด
                blocks: blocks.map((b) =>
                    b.type === "step"
                        ? { ...b, href: b.href?.trim() || undefined, target: b.target?.trim() || undefined }
                        : b,
                ),
                status: published ? "published" : "draft",
                sort,
            });
            if (toast.result(res, published ? "บันทึกและเผยแพร่แล้ว" : "บันทึกฉบับร่างแล้ว") && res.ok && !article)
                router.replace(`/admin/help/articles/${res.data.id}`);
        });
    }

    async function destroy() {
        if (!article) return;
        const yes = await confirm({
            title: "ลบบทความนี้?",
            description: "ลบแล้วกู้คืนไม่ได้ ถ้ายังไม่แน่ใจให้เปลี่ยนเป็นฉบับร่างแทน",
            danger: true,
        });
        if (!yes) return;
        startTransition(async () => {
            const res = await deleteHelpArticle(article.id);
            if (toast.result(res, "ลบบทความแล้ว")) router.replace("/admin/help/articles");
        });
    }

    const viewHref = `${audience === "admin" ? "/admin/help" : "/help"}/${slug}`;

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="flex flex-col gap-5">
                {/* ข้อมูลบทความ */}
                <section className="grid gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:grid-cols-2 sm:p-5">
                    <Field label="ชื่อเรื่อง" className="sm:col-span-2">
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={120}
                            placeholder="เช่น ขั้นตอนรับเคลมของร้าน"
                        />
                    </Field>
                    <Field label="สรุป 1 บรรทัด" className="sm:col-span-2">
                        <Input
                            value={summary}
                            onChange={(e) => setSummary(e.target.value)}
                            maxLength={300}
                            placeholder="บทความนี้ช่วยทำอะไร"
                        />
                    </Field>
                    <Field label="ผู้อ่าน">
                        <select
                            value={audience}
                            onChange={(e) => {
                                const next = e.target.value as GuideAudience;
                                setAudience(next);
                                setTopic(TOPICS[next][0]!.key);
                            }}
                            className="h-12 rounded-md border border-input bg-card px-4"
                        >
                            <option value="customer">ลูกค้า (หน้า /help)</option>
                            <option value="admin">ทีมงานหลังบ้าน</option>
                        </select>
                    </Field>
                    <Field label="หัวข้อ">
                        <select
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="h-12 rounded-md border border-input bg-card px-4"
                        >
                            {TOPICS[audience].map((t) => (
                                <option key={t.key} value={t.key}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="ชื่อลิงก์ (a-z 0-9 -)" hint={`ลิงก์จะเป็น ${viewHref || "…"}`}>
                        <Input
                            value={slug}
                            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                            maxLength={60}
                            placeholder="claim-steps"
                        />
                    </Field>
                    <Field label="คำค้น (คั่นด้วย ,)" hint="คำที่คนมักพิมพ์หา">
                        <Input
                            value={keywords}
                            onChange={(e) => setKeywords(e.target.value)}
                            placeholder="เคลม, ประกัน"
                        />
                    </Field>
                    <Field label="ลำดับ (น้อยขึ้นก่อน)">
                        <Input type="number" value={sort} onChange={(e) => setSort(Number(e.target.value) || 0)} />
                    </Field>
                    <label className="flex items-center gap-3 self-end pb-3 text-sm">
                        <input
                            type="checkbox"
                            checked={published}
                            onChange={(e) => setPublished(e.target.checked)}
                            className="size-5 accent-[var(--primary)]"
                        />
                        เผยแพร่ (ไม่ติ๊ก = ฉบับร่าง มีแค่หลังบ้านที่เห็น)
                    </label>
                </section>

                {/* ส่วนเนื้อหา เรียงลำดับได้ */}
                <section className="flex flex-col gap-3" aria-label="เนื้อหาบทความ">
                    {blocks.map((block, i) => (
                        <div key={i} className="rounded-2xl border border-border bg-card p-3 shadow-sm">
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                <span className="text-xs text-muted-foreground">ส่วนที่ {i + 1}</span>
                                <select
                                    aria-label="ชนิดของส่วนนี้"
                                    value={block.type}
                                    onChange={(e) => update(i, convert(block, e.target.value as BlockType))}
                                    className="h-9 rounded-full border border-input bg-card px-3 text-sm"
                                >
                                    {BLOCK_TYPES.map((t) => (
                                        <option key={t.type} value={t.type}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                                <span className="flex-1" />
                                <IconButton label="เลื่อนขึ้น" disabled={i === 0} onClick={() => move(i, -1)}>
                                    <ArrowUp />
                                </IconButton>
                                <IconButton
                                    label="เลื่อนลง"
                                    disabled={i === blocks.length - 1}
                                    onClick={() => move(i, 1)}
                                >
                                    <ArrowDown />
                                </IconButton>
                                <IconButton label="ลบส่วนนี้" onClick={() => remove(i)}>
                                    <Trash2 />
                                </IconButton>
                            </div>
                            {block.type === "faq" ? (
                                <div className="flex flex-col gap-2">
                                    <Input
                                        aria-label="คำถาม"
                                        value={block.q}
                                        maxLength={200}
                                        placeholder="คำถาม"
                                        onChange={(e) => update(i, { ...block, q: e.target.value })}
                                    />
                                    <Textarea
                                        aria-label="คำตอบ"
                                        value={block.a}
                                        maxLength={800}
                                        placeholder="คำตอบ"
                                        className="min-h-20"
                                        onChange={(e) => update(i, { ...block, a: e.target.value })}
                                    />
                                </div>
                            ) : (
                                <Textarea
                                    aria-label="ข้อความ"
                                    value={block.text}
                                    maxLength={block.type === "step" ? 300 : block.type === "text" ? 1000 : 500}
                                    placeholder={block.type === "step" ? "ทำอะไร ที่ไหน เช่น กดปุ่ม «แจ้งเคลม»" : "ข้อความ"}
                                    className="min-h-20"
                                    onChange={(e) => update(i, { ...block, text: e.target.value })}
                                />
                            )}
                            {block.type === "step" && (
                                <details className="mt-2 text-sm">
                                    <summary className="cursor-pointer text-muted-foreground">
                                        พาไปดู (ไม่บังคับ): หน้าที่ต้องไป และปุ่มที่จะไฮไลต์
                                    </summary>
                                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                        <Input
                                            aria-label="หน้าที่ต้องไป"
                                            value={block.href ?? ""}
                                            placeholder="/support หรือ https://"
                                            onChange={(e) => update(i, { ...block, href: e.target.value })}
                                        />
                                        <Input
                                            aria-label="ชื่อจุดที่จะไฮไลต์ (data-guide)"
                                            value={block.target ?? ""}
                                            placeholder="เช่น support.type"
                                            onChange={(e) => update(i, { ...block, target: e.target.value })}
                                        />
                                    </div>
                                </details>
                            )}
                        </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                        {BLOCK_TYPES.map((t) => (
                            <Button key={t.type} type="button" size="sm" variant="outline" onClick={() => add(t.type)}>
                                <Plus aria-hidden="true" /> {t.label}
                            </Button>
                        ))}
                    </div>
                </section>

                <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={save} loading={pending}>
                        บันทึก
                    </Button>
                    {article?.status === "published" && (
                        <Link href={viewHref} target="_blank" className={buttonVariants({ variant: "outline" })}>
                            <ExternalLink aria-hidden="true" /> ดูบทความจริง
                        </Link>
                    )}
                    <span className="flex-1" />
                    {article && (
                        <Button variant="ghost" className="text-destructive" onClick={destroy} disabled={pending}>
                            <Trash2 aria-hidden="true" /> ลบบทความ
                        </Button>
                    )}
                </div>
            </div>

            {/* ตัวอย่างหน้าตาจริง */}
            <aside className="lg:sticky lg:top-6 lg:self-start">
                <p className="mb-2 text-sm font-medium text-muted-foreground">ตัวอย่างที่ผู้อ่านจะเห็น</p>
                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                    <h2 className="font-display text-xl font-semibold">{title || "ชื่อเรื่อง"}</h2>
                    {summary && <p className="mb-3 text-sm text-muted-foreground">{summary}</p>}
                    <GuideBlocks title={title || "ตัวอย่าง"} blocks={blocks.filter(filled)} compact />
                </div>
            </aside>
        </div>
    );
}

function Field({
    label,
    hint,
    className,
    children,
}: {
    label: string;
    hint?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        // ครอบด้วย <label> ให้ชื่อช่องผูกกับช่องกรอก (โปรแกรมอ่านหน้าจออ่านได้)
        <label className={`flex flex-col gap-1.5 ${className ?? ""}`}>
            <span className="text-sm font-medium">{label}</span>
            {children}
            {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        </label>
    );
}

function IconButton({
    label,
    onClick,
    disabled,
    children,
}: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            disabled={disabled}
            className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted disabled:opacity-30 [&_svg]:size-4"
        >
            {children}
        </button>
    );
}
