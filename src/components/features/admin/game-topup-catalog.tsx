"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";

import { importGameTopup, importTopupBatch } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import type { WepayTab } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";

import { PreviewRows } from "./admin-preview";
import { TAB_TEXT } from "./game-topup-text";

type Game = {
    company_id: string;
    name: string;
    packages: number;
    available: number;
    min_price: number | null;
    needs_server: boolean;
    discount_percent: number;
    example_100: { sale_satang: number; cost_satang: number; profit_satang: number };
    amounts?: { price: number; label: string }[];
    imported: { slug: string; status: string } | null;
};

// ชื่อ/หน้าร้านของแต่ละประเภท (แท็บใน /admin/game-topup) → game-topup-text.ts

/** ค่ายที่มีเกิน 30 ยอด: เลือกยอดที่จะขาย (ค่าที่เลือกเก็บใน ref ให้ปุ่มยืนยันอ่าน) */
function AmountPicker({
    amounts,
    picked,
}: {
    amounts: { price: number; label: string }[];
    picked: React.RefObject<Set<number>>;
}) {
    const [sel, setSel] = useState(() => new Set(picked.current));
    const toggle = (price: number) => {
        const next = new Set(sel);
        if (next.has(price)) next.delete(price);
        else next.add(price);
        picked.current = next;
        setSel(next);
    };
    return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-medium">เลือกยอดที่จะขาย ({sel.size}/{amounts.length})</legend>
            <div className="grid max-h-64 grid-cols-2 gap-1 overflow-y-auto rounded-lg border border-border p-2 text-sm">
                {amounts.map((a) => (
                    <label key={`${a.price}-${a.label}`} className="flex items-start gap-2 rounded p-1 hover:bg-muted">
                        <input type="checkbox" checked={sel.has(a.price)} onChange={() => toggle(a.price)} />
                        <span>
                            ฿{a.price} <span className="text-xs text-muted-foreground">{a.label}</span>
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

/**
 * รายชื่อเกม / ค่ายมือถือ / บัตร จาก wePAY (หลังบ้าน /admin/game-topup?tab=) → กด "นำเข้า" = สร้างสินค้า + แพ็กเกจ
 *   ราคาขายคิดจาก "กฎกำไร" ของประเภทนี้ (การ์ดกฎกำไรด้านบน — topup-pricing-card.tsx) + ส่วนลด wePAY ที่ซิงก์ได้
 *   นำเข้าซ้ำ = อัปเดตแพ็กเกจ/ราคา/ปิดแพ็กเกจที่เลิกขาย · ราคาอัปเดตเองทุก 10 นาที (wepay-sync)
 * ส่ง → importGameTopup (app/actions/admin.ts) → API POST /admin/game-topup/import
 */
export default function GameCatalog({
    type,
    games,
    categories,
    allCategories,
}: {
    type: WepayTab;
    games: Game[];
    categories: { id: string; name: string }[];
    allCategories: { id: string; name: string }[];
}) {
    const router = useRouter();
    const text = TAB_TEXT[type];
    const choices = categories.length ? categories : allCategories; // แนะนำหมวดชนิดเดียวกันก่อน
    const [categoryId, setCategoryId] = useState(choices[0]?.id ?? "");
    const [publish, setPublish] = useState(false);
    const [q, setQ] = useState("");
    const [busy, setBusy] = useState<string | null>(null);
    const [, start] = useTransition();
    const picked = useRef<Set<number>>(new Set());

    const [report,setReport]=useState("");
    async function importAll(){
        if(!categoryId)return toast.error("กรุณาเลือกหมวดหมู่");
        if(!await confirm({title:`นำเข้า ${games.length} ค่ายทั้งหมด?`,description:`รวมทุกยอดในแท็บนี้ แม้จะค้นหาอยู่ สินค้าเดิมคงสถานะเดิม สินค้าใหม่${publish?"จะเปิดขายเมื่อระบบพร้อม":"บันทึกเป็นฉบับร่าง"}`}))return;
        setBusy("*");
        const failed:string[]=[];
        let draft=0,done=0;
        try {
            for(let i=0;i<games.length;i+=8){
                setReport(`กำลังนำเข้า ${i}/${games.length} ค่าย`);
                const companies=games.slice(i,i+8).map(g=>g.company_id);
                const r=await importTopupBatch({companies,category_id:categoryId,type,status:publish?"active":"draft"});
                if(!r.ok){failed.push(...companies);continue;}
                for(const g of r.data){
                    if(g.status==="failed")failed.push(g.company);
                    else {done++; if(g.status==="draft")draft++;}
                }
            }
            setReport(`สำเร็จ ${done} ค่าย · ฉบับร่าง ${draft}${failed.length?" · ไม่สำเร็จ "+failed.join(", "):""}`);
        } catch {setReport("การเชื่อมต่อขัดข้อง ลองนำเข้าซ้ำได้")} finally {setBusy(null);router.refresh()}
    }
    const shown = useMemo(() => {
        const t = q.trim().toLowerCase();
        return games.filter((g) => !t || g.name.toLowerCase().includes(t) || g.company_id.toLowerCase().includes(t));
    }, [games, q]);

    async function importOne(g: Game) {
        if (busy) return;
        if (!g.imported && !categoryId) return toast.error("กรุณาเลือกหมวดหมู่");
        const label = g.imported ? "อัปเดตราคา/แพ็กเกจ" : "นำเข้า";
        const many = g.amounts && g.amounts.length > 30;
        picked.current = new Set(
            many ? [...new Set(g.amounts!.map((a) => a.price))].sort((a, b) => a - b) : [],
        );
        if (
            !(await confirm({
                title: `พรีวิวก่อน${label}`,
                description: publish
                    ? `ลูกค้าจะเห็นสินค้าที่หน้า ${text.store} เมื่อเปิดช่องทางนี้และสินค้าพร้อมขาย`
                    : "สินค้าจะอยู่ในหลังบ้านเป็นฉบับร่าง",
                confirmText: label,
                cancelText: "กลับไปแก้ไข",
                body: (
                    <div className="space-y-3">
                        <PreviewRows
                            rows={[
                                { label: `${text.noun}จาก wePAY`, value: g.name },
                                {
                                    label: "หมวดสินค้า",
                                    value: g.imported
                                        ? "หมวดเดิมของสินค้า"
                                        : choices.find((category) => category.id === categoryId)?.name,
                                },
                                { label: "แพ็กเกจ", value: many ? "เลือกด้านล่าง" : `${g.packages} แพ็กเกจ` },
                                {
                                    label: "ตัวอย่าง ยอด 100 บาท",
                                    value: `ขาย ${formatTHB(g.example_100.sale_satang)} · ทุน ${formatTHB(g.example_100.cost_satang)} · กำไร ${formatTHB(g.example_100.profit_satang)}`,
                                },
                                { label: "สถานะ", value: publish ? "เปิดขาย" : "ฉบับร่าง" },
                            ]}
                        />
                        {many && <AmountPicker amounts={g.amounts!} picked={picked} />}
                    </div>
                ),
            }))
        )
            return;
        if (many && picked.current.size === 0) return toast.error("เลือกอย่างน้อย 1 ยอด");
        setBusy(g.company_id);
        start(async () => {
            const r = await importGameTopup({
                type,
                company_id: g.company_id,
                category_id: categoryId || undefined,
                ...(many ? { amounts: [...picked.current] } : {}),
                status: publish ? "active" : "draft",
            });
            setBusy(null);
            toast.result(
                r,
                r.ok
                    ? `${g.name}: ${r.data.packages} แพ็กเกจ${r.data.disabled ? ` · ปิด ${r.data.disabled} แพ็กเกจที่เลิกขาย` : ""}`
                    : "",
            );
            if (r.ok) router.refresh();
        });
    }

    return (
        <section aria-labelledby="catalog" className="space-y-4">
            <h2 id="catalog" className="text-lg font-medium">
                {text.noun}จาก wePAY ({games.length})
            </h2>
            <div className="grid gap-3 rounded-2xl border border-border bg-card shadow-sm p-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                    <Label htmlFor="cat">หมวดหมู่ (นำเข้าครั้งแรก)</Label>
                    <select
                        id="cat"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                        {choices.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>
                <label className="flex items-end gap-2 pb-2 text-sm">
                    <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
                    เปิดขายทันที (ไม่ติ๊ก = ฉบับร่าง)
                </label>
                <div className="space-y-1.5">
                    <Label htmlFor="q">ค้นหา{text.noun}</Label>
                    <Input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={text.search} />
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-3"><Button disabled={!!busy||!games.length} onClick={importAll}>นำเข้าทั้งหมด {games.length} ค่าย</Button><p role="status" className="text-sm">{report}</p></div>
            {/* มือถือ: แต่ละค่ายเป็นการ์ด (vz-card-table ใน styles/globals.css) */}
            <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:shadow-none">
                <table className="vz-card-table w-full text-sm">
                    <thead className="text-left text-muted-foreground">
                        <tr className="border-b border-border">
                            <th className="p-3 font-medium">{text.noun}</th>
                            <th className="p-3 font-medium">แพ็กเกจ</th>
                            <th className="p-3 font-medium">ส่วนลด wePAY</th>
                            <th className="p-3 font-medium">ยอด 100 บาท → ขาย / กำไร</th>
                            <th className="p-3 font-medium">สถานะ</th>
                            <th className="p-3" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {shown.map((g) => (
                            <tr key={g.company_id}>
                                <td className="p-3">
                                    <p className="font-medium">{g.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {g.company_id}
                                        {g.needs_server ? " · ต้องระบุเซิร์ฟเวอร์/โซน" : ""}
                                    </p>
                                </td>
                                <td className="p-3" data-label="แพ็กเกจ">
                                    {g.available}/{g.packages}
                                </td>
                                <td className="p-3" data-label="ส่วนลด wePAY">{g.discount_percent ? `${g.discount_percent}%` : "-"}</td>
                                <td className="p-3" data-label="ยอด 100 บาท → ขาย / กำไร">
                                    {formatTHB(g.example_100.sale_satang)}{" "}
                                    <span className="text-xs text-success">
                                        +{formatTHB(g.example_100.profit_satang)}
                                    </span>
                                </td>
                                <td className="p-3" data-label="สถานะ">
                                    {g.imported ? (
                                        <Link
                                            href={`${text.store}/${g.imported.slug}`}
                                            className="hover:underline"
                                        >
                                            <Badge tone={g.imported.status === "active" ? "mint" : "neutral"}>
                                                {g.imported.status === "active" ? "ขายอยู่" : g.imported.status}
                                            </Badge>
                                        </Link>
                                    ) : (
                                        <Badge tone="neutral">ยังไม่นำเข้า</Badge>
                                    )}
                                </td>
                                <td className="p-3 text-right">
                                    <Button
                                        size="sm"
                                        variant="soft"
                                        loading={busy === g.company_id}
                                        disabled={busy !== null}
                                        onClick={() => importOne(g)}
                                    >
                                        {g.imported ? "อัปเดตราคา/แพ็กเกจ" : "นำเข้า"}
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
