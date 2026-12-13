"use client";

import { Circle, CircleCheck, Eye, Monitor, Smartphone } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay/modal";
import { HOME_PRESETS } from "@/lib/home-design";
import { cn } from "@/lib/utils";
import { HOME_TEMPLATES, type HomeDesign } from "@/lib/validators/home-design";

const templates = {
    original: {
        name: "หน้าแรกแบบเดิม",
        layout: "ลำดับบล็อกของร้าน",
        description: "ใช้แบนเนอร์ หมวด และชั้นสินค้าตามลำดับที่จัดไว้ในหน้า Section",
    },
    ...HOME_PRESETS,
};
const templateIds = ["original", ...HOME_TEMPLATES] as const;

export function templateName(template: HomeDesign["template"]) {
    return templates[template].name;
}

export function HomeTemplateGallery({
    draft,
    published,
    pending,
    onChoose,
}: {
    draft: HomeDesign;
    published: HomeDesign["template"];
    pending: boolean;
    onChoose: (template: HomeDesign["template"]) => void;
}) {
    return (
        <section className="space-y-4" aria-labelledby="choose-home-template">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 id="choose-home-template" className="font-display text-xl font-semibold">เลือกเทมเพลต</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ภาพการ์ดแสดงหน้าร้านด้วยสินค้าตัวอย่าง เลือกแบบที่ชอบแล้วดูพรีวิวด้วยสินค้าของร้าน
                    </p>
                </div>
                <StorePreview draft={draft} pending={pending} onChoose={onChoose} />
            </div>
            <fieldset disabled={pending} aria-labelledby="choose-home-template" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {templateIds.map((template) => {
                    const { name, layout, description } = templates[template];
                    const selected = template === draft.template;
                    const SelectionIcon = selected ? CircleCheck : Circle;
                    return (
                        <label
                            key={template}
                            className={cn(
                                "relative grid min-w-0 cursor-pointer content-start overflow-hidden rounded-2xl border bg-card text-card-foreground transition-colors focus-within:ring-2 focus-within:ring-ring",
                                selected ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/70",
                            )}
                        >
                            <input
                                type="radio"
                                name="home-template"
                                className="sr-only"
                                aria-label={name}
                                checked={selected}
                                onChange={() => onChoose(template)}
                            />
                            <div className="border-b border-border bg-muted p-2.5">
                                <Image
                                    src={`/home-designs/${template}-sample.webp`}
                                    alt=""
                                    width={960}
                                    height={750}
                                    sizes="(min-width: 1280px) 28vw, (min-width: 640px) 45vw, 94vw"
                                    className="aspect-[32/25] w-full rounded-lg border border-border object-cover"
                                />
                            </div>
                            <div className="grid gap-2 p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <span className="font-display leading-snug font-semibold">{name}</span>
                                    <SelectionIcon
                                        aria-hidden="true"
                                        className={cn("size-5 shrink-0", selected ? "text-primary" : "text-muted-foreground")}
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="rounded-md bg-secondary px-2 py-1 text-secondary-foreground">{layout}</span>
                                    {template === published && <span className="font-medium text-primary">เผยแพร่อยู่</span>}
                                </div>
                                <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
                            </div>
                        </label>
                    );
                })}
            </fieldset>
        </section>
    );
}

function StorePreview({
    draft,
    pending,
    onChoose,
}: {
    draft: HomeDesign;
    pending: boolean;
    onChoose: (template: HomeDesign["template"]) => void;
}) {
    const [mobile, setMobile] = useState(false);
    return (
        <Modal
            title={`พรีวิว ${templateName(draft.template)}`}
            description="สลับดูรูปแบบด้วยข้อมูลจริงของร้าน การเลือกมีผลเมื่อกดเผยแพร่"
            className="max-w-[84rem] bg-background"
            trigger={<Button type="button" variant="outline"><Eye /> ดูพรีวิวหน้าร้าน</Button>}
        >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <label className="flex flex-wrap items-center gap-2 text-sm">
                    เทมเพลตในพรีวิว
                    <select
                        className="h-9 max-w-full rounded-lg border border-input bg-background px-2"
                        disabled={pending}
                        value={draft.template}
                        onChange={(event) => onChoose(event.target.value as HomeDesign["template"])}
                    >
                        {templateIds.map((template) => <option key={template} value={template}>{templateName(template)}</option>)}
                    </select>
                </label>
                <div className="flex flex-wrap gap-2" role="group" aria-label="ขนาดหน้าจอ">
                    <Button type="button" size="sm" variant={mobile ? "ghost" : "soft"} aria-pressed={!mobile} onClick={() => setMobile(false)}>
                        <Monitor /> เดสก์ท็อป
                    </Button>
                    <Button type="button" size="sm" variant={mobile ? "soft" : "ghost"} aria-pressed={mobile} onClick={() => setMobile(true)}>
                        <Smartphone /> มือถือ
                    </Button>
                </div>
            </div>
            <PreviewViewport draft={draft} width={mobile ? 390 : 1280} />
        </Modal>
    );
}

function PreviewViewport({ draft, width }: { draft: HomeDesign; width: number }) {
    const surface = useRef<HTMLDivElement>(null);
    const [available, setAvailable] = useState(0);
    const encoded = encodeURIComponent(JSON.stringify(draft));
    const scale = Math.min(1, available / width);
    const [loaded, setLoaded] = useState<string>();

    useEffect(() => {
        const viewport = surface.current;
        if (!viewport) return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry) setAvailable(entry.contentRect.width);
        });
        observer.observe(viewport);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={surface}
            className="relative overflow-hidden rounded-xl border border-border bg-muted"
            aria-busy={loaded !== encoded}
        >
            <div
                className="mx-auto h-[min(58dvh,54rem)]"
                style={{ width: width * scale }}
            >
                <iframe
                    key={encoded}
                    title="ตัวอย่างหน้าร้าน"
                    src={`/home-design-preview?design=${encoded}`}
                    sandbox="allow-same-origin allow-scripts"
                    referrerPolicy="no-referrer"
                    onLoad={() => setLoaded(encoded)}
                    className="block origin-top-left border-0 bg-background"
                    style={{
                        width,
                        height: `calc(100% / ${scale || 1})`,
                        transform: `scale(${scale})`,
                    }}
                />
            </div>
        </div>
    );
}
