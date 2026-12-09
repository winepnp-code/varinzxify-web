"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { importGameTopup } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";

type Game = {
    company_id: string;
    name: string;
    packages: number;
    available: number;
    min_price: number | null;
    needs_server: boolean;
    imported: { slug: string; status: string } | null;
};

/**
 * รายชื่อเกมทั้งหมดจาก wePAY (หลังบ้าน /admin/game-topup) → กด "นำเข้า" = สร้างสินค้าเกม + แพ็กเกจ
 *   ราคาขาย = ราคาทุน wePAY + % กำไร (ปัดขึ้นเป็นสตางค์) · นำเข้าซ้ำ = อัปเดตแพ็กเกจ/ราคา/ปิดแพ็กเกจที่เลิกขาย
 * ส่ง → importGameTopup (app/actions/admin.ts) → API POST /admin/game-topup/import
 */
export default function GameCatalog({
    games,
    categories,
    allCategories,
    markup,
}: {
    games: Game[];
    categories: { id: string; name: string }[];
    allCategories: { id: string; name: string }[];
    markup: number;
}) {
    const router = useRouter();
    const choices = categories.length ? categories : allCategories; // แนะนำหมวดชนิด "เกม" ก่อน
    const [categoryId, setCategoryId] = useState(choices[0]?.id ?? "");
    const [percent, setPercent] = useState(String(markup));
    const [publish, setPublish] = useState(false);
    const [q, setQ] = useState("");
    const [busy, setBusy] = useState<string | null>(null);
    const [, start] = useTransition();

    const shown = useMemo(() => {
        const t = q.trim().toLowerCase();
        return games.filter((g) => !t || g.name.toLowerCase().includes(t) || g.company_id.toLowerCase().includes(t));
    }, [games, q]);

    function importOne(g: Game) {
        const m = Number(percent);
        if (!Number.isFinite(m) || m < 0 || m > 100) return toast.error("% กำไรต้องอยู่ระหว่าง 0–100");
        if (!g.imported && !categoryId) return toast.error("กรุณาเลือกหมวดหมู่");
        setBusy(g.company_id);
        start(async () => {
            const r = await importGameTopup({
                company_id: g.company_id,
                category_id: categoryId || undefined,
                markup_percent: m,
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
                เกมจาก wePAY ({games.length})
            </h2>
            <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-4">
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
                <div className="space-y-1.5">
                    <Label htmlFor="markup">% กำไรจากราคาทุน</Label>
                    <Input id="markup" inputMode="decimal" value={percent} onChange={(e) => setPercent(e.target.value)} />
                </div>
                <label className="flex items-end gap-2 pb-2 text-sm">
                    <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
                    เปิดขายทันที (ไม่ติ๊ก = ฉบับร่าง)
                </label>
                <div className="space-y-1.5">
                    <Label htmlFor="q">ค้นหาเกม</Label>
                    <Input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ชื่อหรือรหัส เช่น ROV" />
                </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
                <table className="w-full text-sm">
                    <thead className="text-left text-muted-foreground">
                        <tr className="border-b border-border">
                            <th className="p-3 font-medium">เกม</th>
                            <th className="p-3 font-medium">แพ็กเกจ</th>
                            <th className="p-3 font-medium">ทุนเริ่ม</th>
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
                                <td className="p-3">
                                    {g.available}/{g.packages}
                                    {g.packages > 30 && <span className="text-xs text-muted-foreground"> (นำเข้าได้ 30)</span>}
                                </td>
                                <td className="p-3">{g.min_price !== null ? `฿${g.min_price}` : "-"}</td>
                                <td className="p-3">
                                    {g.imported ? (
                                        <Link href={`/games/${g.imported.slug}`} className="hover:underline">
                                            <Badge tone={g.imported.status === "active" ? "mint" : "neutral"}>
                                                {g.imported.status === "active" ? "ขายอยู่" : g.imported.status}
                                            </Badge>
                                        </Link>
                                    ) : (
                                        <Badge tone="neutral">ยังไม่นำเข้า</Badge>
                                    )}
                                </td>
                                <td className="p-3 text-right">
                                    <Button size="sm" variant="soft" loading={busy === g.company_id} onClick={() => importOne(g)}>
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
