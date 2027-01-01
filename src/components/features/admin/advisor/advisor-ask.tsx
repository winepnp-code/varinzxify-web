"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { askAdvisor } from "@/app/actions/advisor";
import { ADMIN_CARD } from "@/components/features/admin/ui";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import type { advisorService } from "@api/modules/advisor/advisor.service";

type Ai = Awaited<ReturnType<typeof advisorService.overview>>["ai"];
type Reply = Awaited<ReturnType<typeof advisorService.ask>>;

const EXAMPLES = ["ตัวไหนขายแล้วขาดทุน", "วันนี้ควรซื้อบัญชีไหนมาเติม", "ราคาส่งควรตั้งเท่าไร", "ตัวไหนเสี่ยงค้างสต๊อก"];

/** กล่องถาม AI: ส่งข้อมูลให้ OpenAI เฉพาะตอนกดปุ่ม · คำแนะนำไม่เปลี่ยนราคาหรือสต๊อกเอง */
export default function AdvisorAsk({ ai, empty, total }: { ai: Ai; empty: boolean; total: number }) {
    const [question, setQuestion] = useState("");
    const [reply, setReply] = useState<Reply>();
    const [pending, start] = useTransition();

    function ask(text: string) {
        setQuestion(text);
        start(async () => {
            const res = await askAdvisor(text);
            if (res.ok) setReply(res.data);
            else toast.error(res.message);
        });
    }

    return (
        <section className={`${ADMIN_CARD} space-y-4 p-5`}>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Sparkles className="size-5 text-primary" aria-hidden="true" /> ถาม AI
            </h2>
            {!ai.ready && (
                <div className="space-y-2 rounded-xl bg-muted p-4 text-sm">
                    <p className="font-medium">ยังไม่ได้เชื่อม OpenAI (ตัวเลขด้านล่างใช้ได้แล้ว)</p>
                    <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                        <li>
                            สร้างคีย์ที่{" "}
                            <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-primary underline">
                                OpenAI
                            </a>{" "}
                            และเติมเครดิตในบัญชี
                        </li>
                        <li>
                            ใส่ใน Vercel ของ API ชื่อ <code>OPENAI_API_KEY</code> แล้ว Redeploy
                        </li>
                    </ol>
                </div>
            )}
            <form
                className="space-y-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    ask(question.trim());
                }}
            >
                <textarea
                    aria-label="คำถามถึง AI"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    maxLength={500}
                    rows={2}
                    disabled={!ai.ready || empty || pending}
                    placeholder="ถามเรื่องราคาหรือสต๊อก เว้นว่างไว้ก็ได้ AI จะสรุปสิ่งที่ควรทำก่อน"
                    className="w-full rounded-xl border border-input bg-background p-3 text-sm disabled:opacity-60"
                />
                <div className="flex flex-wrap gap-2">
                    {EXAMPLES.map((text) => (
                        <Button
                            key={text}
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!ai.ready || empty || pending}
                            onClick={() => ask(text)}
                        >
                            {text}
                        </Button>
                    ))}
                </div>
                <Button type="submit" loading={pending} disabled={!ai.ready || empty}>
                    ให้ AI แนะนำ
                </Button>
            </form>
            {reply && (
                <div className="space-y-3 border-t border-border pt-4" aria-live="polite">
                    <p className="text-sm leading-relaxed whitespace-pre-line">{reply.answer}</p>
                    {reply.actions.length > 0 && (
                        <ol className="space-y-2">
                            {reply.actions.map((a, i) => (
                                <li key={`${a.variant_id}-${i}`} className="flex gap-3 rounded-xl bg-muted/60 p-3 text-sm">
                                    <span className="font-semibold text-primary tabular-nums">{i + 1}</span>
                                    <div className="min-w-0">
                                        <Link href={`/admin/products/${a.product_id}`} className="font-medium hover:underline">
                                            {a.name}
                                        </Link>
                                        <p className="text-muted-foreground">{a.text}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    )}
                    <p className="text-xs text-muted-foreground">AI อาจสรุปผิดได้ เทียบกับตัวเลขในรายการด้านล่างก่อนแก้ราคา</p>
                </div>
            )}
            <p className="text-xs text-muted-foreground">
                เมื่อกดถาม ระบบส่งชื่อแพ็กเกจ ทุน ราคาปัจจุบันและที่เคยตั้ง ยอดขายรวม และจำนวนคงเหลือให้ OpenAI ({ai.model}) ไม่ส่งข้อมูลลูกค้าหรือบัญชีที่ขาย ·
                ถามได้วันละ {ai.daily_limit} ครั้ง
                {total > ai.max_rows && ` · AI เห็น ${ai.max_rows} แพ็กเกจแรกจาก ${total}`}
            </p>
        </section>
    );
}
