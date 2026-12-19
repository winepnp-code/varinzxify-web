"use client";

import { Download, Ruler } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * คู่มือขนาดแบนเนอร์หลัก (Hero) + ปุ่มดาวน์โหลดแม่แบบไปทำป้าย
 * - ใช้ที่: admin/hero-banner-editor.tsx และหน้าเพิ่ม/แก้แบนเนอร์ (app/admin/r/[resource]/[id]/page.tsx)
 * - ตัวเลขผูกกับ lib/image-compress.ts (banner ย่อเหลือ 1600×600) และสัดส่วนหน้าร้าน (home/hero-carousel.tsx: คอม 8:3 · มือถือ 16:9)
 */
const W = 1600;
const H = 600;
/** มือถือแสดง 16:9 → ตัดขอบซ้ายขวาข้างละ 267 px (ปัดขึ้นให้ปลอดภัย) เหลือกลางรูปกว้าง 1066 px */
const SIDE = Math.ceil((W - (H * 16) / 9) / 2);
const SAFE = W - SIDE * 2;
const n = (v: number) => v.toLocaleString("th-TH");

/** วาดแม่แบบ PNG 1600×600 มีเส้นกรอบพื้นที่ปลอดภัย แล้วดาวน์โหลด (ทำในเครื่อง ไม่ส่งไปไหน) */
function downloadTemplate() {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    if (!g) return;
    // พื้นหลัง + แถบขอบที่มือถือจะตัดทิ้ง
    g.fillStyle = "#f4f4f5";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#e4e4e7";
    g.fillRect(0, 0, SIDE, H);
    g.fillRect(W - SIDE, 0, SIDE, H);
    // กรอบพื้นที่ปลอดภัย (เส้นประ)
    g.setLineDash([16, 12]);
    g.lineWidth = 4;
    g.strokeStyle = "#e11d48";
    g.strokeRect(SIDE + 2, 2, SAFE - 4, H - 4);
    g.setLineDash([]);
    // ข้อความกำกับ
    g.fillStyle = "#3f3f46";
    g.textAlign = "center";
    g.font = "bold 56px sans-serif";
    g.fillText(`${W} × ${H} px`, W / 2, H / 2 - 40);
    g.font = "30px sans-serif";
    g.fillText(`พื้นที่ปลอดภัย ${SAFE} × ${H} px — ใส่ข้อความ/โลโก้/สินค้าในกรอบนี้`, W / 2, H / 2 + 20);
    g.fillText("(มือถือเห็นแค่ในกรอบ · คอมเห็นเต็มรูป)", W / 2, H / 2 + 65);
    g.font = "24px sans-serif";
    g.fillStyle = "#71717a";
    g.save();
    for (const x of [SIDE / 2, W - SIDE / 2]) {
        g.fillText("เฉพาะพื้นหลัง", x, H / 2 - 10);
        g.fillText(`${SIDE} px`, x, H / 2 + 25);
    }
    g.restore();
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `banner-template-${W}x${H}.png`;
    a.click();
}

export default function BannerSizeGuide() {
    return (
        <section className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base">
                    <Ruler className="size-4 text-primary" aria-hidden="true" /> ขนาดป้ายแบนเนอร์หลัก
                </h2>
                <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
                    <Download aria-hidden="true" /> ดาวน์โหลดแม่แบบ {W}×{H}
                </Button>
            </div>

            {/* ตัวอย่างป้ายย่อส่วน: สัดส่วนจริง 8:3 + เส้นบอกความยาว/ความสูง */}
            <div className="mt-4 grid grid-cols-[auto_1fr] gap-2 text-xs text-muted-foreground">
                <span />
                <span className="flex items-center gap-2">
                    <span className="h-px flex-1 bg-foreground/30" />
                    ยาว (กว้าง) {n(W)} px
                    <span className="h-px flex-1 bg-foreground/30" />
                </span>
                <span className="flex rotate-180 items-center gap-2 [writing-mode:vertical-rl]">
                    <span className="w-px flex-1 bg-foreground/30" />
                    สูง {n(H)} px
                    <span className="w-px flex-1 bg-foreground/30" />
                </span>
                <div className="relative flex aspect-[8/3] overflow-hidden rounded-lg border bg-muted">
                    <span className="grid flex-1 place-items-center bg-foreground/5 p-1 text-center">
                        {/* จอแคบซ่อนคำ (ที่ไม่พอ) · รายละเอียดอยู่ในรายการด้านล่าง */}
                        <span className="hidden sm:block">
                            เฉพาะพื้นหลัง
                            <br />
                            {SIDE} px
                        </span>
                    </span>
                    <span
                        className="grid place-items-center border-2 border-dashed border-primary bg-pastel-pink/60 p-2 text-center text-foreground"
                        style={{ width: `${(SAFE / W) * 100}%` }}
                    >
                        <span>
                            <b className="block text-sm">พื้นที่ปลอดภัย</b>
                            {n(SAFE)} × {n(H)} px
                            <span className="block">ใส่ข้อความ/โลโก้/สินค้าตรงนี้</span>
                        </span>
                    </span>
                    <span className="grid flex-1 place-items-center bg-foreground/5 p-1 text-center">
                        {/* จอแคบซ่อนคำ (ที่ไม่พอ) · รายละเอียดอยู่ในรายการด้านล่าง */}
                        <span className="hidden sm:block">
                            เฉพาะพื้นหลัง
                            <br />
                            {SIDE} px
                        </span>
                    </span>
                </div>
            </div>

            <ul className="mt-4 grid gap-1.5 text-sm">
                <li>
                    <b>ขนาดป้าย:</b> ยาว {n(W)} × สูง {n(H)} px (สัดส่วน 8:3) · ใหญ่กว่านี้ได้ถ้าสัดส่วนเท่ากัน ระบบย่อให้เอง
                </li>
                <li>
                    <b>คอม:</b> เห็นเต็มรูป · <b>มือถือ:</b> เห็นเฉพาะกรอบกลาง {n(SAFE)} × {n(H)} px (ขอบซ้ายขวาถูกตัดข้างละ{" "}
                    {SIDE} px)
                </li>
                <li>
                    <b>ไฟล์:</b> JPG / PNG / WebP / AVIF ไม่เกิน 10 MB
                </li>
                <li className="text-muted-foreground">
                    ป้ายโปรโมชั่น (ตำแหน่ง Promotional) แสดงแบบย่อเต็มรูปไม่ตัดขอบ ใช้ขนาดเดียวกันได้
                </li>
            </ul>
        </section>
    );
}
