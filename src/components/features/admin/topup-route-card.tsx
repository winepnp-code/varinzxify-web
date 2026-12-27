"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveTopupRoute } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirm, toast } from "@/components/ui/overlay";

type Route = "wepay" | "seller";
const ROUTE_TEXT: Record<Route, string> = { wepay: "wePAY", seller: "เซลล์ Garena" };

/**
 * การ์ด "ช่องทางเติม" (หลังบ้าน /admin/game-topup แท็บเติมเกม) — สลับ wePAY ↔ เซลล์ที่ซื้อจาก Garena โดยตรง รายเกม
 *   wePAY = ส่งอัตโนมัติ · เซลล์ = งานเข้าคิวเติมเกม ทีมงานเติมให้แล้วกดยืนยัน (/admin/game-delivery)
 * ข้อมูล: API GET /admin/game-topup/routes · บันทึก: saveTopupRoute → PUT /admin/game-topup/route (มีผลกับรายการใหม่เท่านั้น)
 */
export default function TopupRouteCard({ games }: { games: { company_id: string; name: string; route: Route }[] }) {
    const router = useRouter();
    const [picked, setPicked] = useState<string[]>([]);
    const [pending, start] = useTransition();
    const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

    function save(route: Route) {
        start(async () => {
            const ok = await confirm({
                title: `สลับ ${picked.length} เกมไป${ROUTE_TEXT[route]}?`,
                description:
                    route === "seller"
                        ? "รายการใหม่จะไม่ส่ง wePAY ทีมงานต้องเติมผ่านเซลล์แล้วกดยืนยันที่คิวเติมเกม ราคาขายยังคิดจากทุน wePAY ตรวจว่าเซลล์ไม่แพงกว่าก่อน"
                        : "รายการใหม่จะส่ง wePAY อัตโนมัติ รายการที่รอเซลล์อยู่ยังต้องทำต่อให้จบ",
                confirmText: "สลับช่องทาง",
            });
            if (!ok) return;
            const r = await saveTopupRoute({ company_ids: picked, route });
            toast.result(r, `สลับไป${ROUTE_TEXT[route]}แล้ว`);
            if (r.ok) {
                setPicked([]);
                router.refresh();
            }
        });
    }

    return (
        <section aria-labelledby="topup-route" className="mb-6 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div>
                <h2 id="topup-route" className="font-medium">
                    ช่องทางเติม
                </h2>
                <p className="text-sm text-muted-foreground">
                    wePAY เติมอัตโนมัติ · เซลล์ Garena ทีมงานเติมเองแล้วกดยืนยันที่คิวเติมเกม
                </p>
            </div>
            {games.length === 0 ? (
                <p className="text-sm text-muted-foreground">ยังไม่มีเกมที่นำเข้า นำเข้าเกมด้านล่างก่อน</p>
            ) : (
                <>
                    <ul className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                        {games.map((g) => (
                            <li key={g.company_id}>
                                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm has-checked:border-primary">
                                    <input
                                        type="checkbox"
                                        className="size-4 accent-primary"
                                        checked={picked.includes(g.company_id)}
                                        onChange={() => toggle(g.company_id)}
                                    />
                                    <span className="min-w-0 flex-1 truncate">{g.name}</span>
                                    <Badge tone={g.route === "seller" ? "peach" : "mint"}>{ROUTE_TEXT[g.route]}</Badge>
                                </label>
                            </li>
                        ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" loading={pending} disabled={!picked.length} onClick={() => save("seller")}>
                            สลับไปเซลล์ Garena
                        </Button>
                        <Button size="sm" variant="soft" disabled={pending || !picked.length} onClick={() => save("wepay")}>
                            สลับไป wePAY
                        </Button>
                        <span className="text-sm text-muted-foreground">เลือกแล้ว {picked.length} เกม</span>
                    </div>
                </>
            )}
        </section>
    );
}
