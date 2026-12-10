import { formatTHB } from "@/lib/validators";

/**
 * เครื่องมือเล็กๆ ของกราฟ Dashboard หลังบ้าน (components/features/admin/dashboard/*)
 * กราฟทั้งหมดเป็น SVG ล้วน ไม่ใช้ไลบรารีกราฟ (เบา + เรนเดอร์ฝั่งเซิร์ฟเวอร์)
 */

/** สีกราฟ 1–6 (ผสมจาก token ธีมใน dashboard.css → เปลี่ยนตามธีม/โหมดมืด) */
export const chartColor = (i: number) => `var(--vz-c${(i % 6) + 1})`;

/** เงินสตางค์ → "฿1,234" (รองรับค่าติดลบ เช่น กำไรขาดทุน) */
export const money = (satang: number) => (satang < 0 ? `-${formatTHB(-satang)}` : formatTHB(satang));

/** เงินแบบย่อสำหรับแกนกราฟ: ฿1.2K / ฿3.4M */
export const moneyShort = (satang: number) =>
    "฿" + new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(satang / 100);

/** % เปลี่ยนแปลง (ไม่มีฐาน = null) */
export const changePct = (now: number, before: number | null | undefined) =>
    before ? ((now - before) / Math.abs(before)) * 100 : null;

/** เส้นโค้งผ่านทุกจุด (Catmull-Rom → Bezier) สำหรับกราฟคลื่น */
export function smoothPath(points: [number, number][]): string {
    if (points.length === 0) return "";
    if (points.length === 1) return `M${points[0]![0]} ${points[0]![1]}`;
    let d = `M${points[0]![0]} ${points[0]![1]}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i - 1] ?? points[i]!;
        const p1 = points[i]!;
        const p2 = points[i + 1]!;
        const p3 = points[i + 2] ?? p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0]!.toFixed(1)} ${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)} ${c2[1]!.toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    return d;
}

/** ชื่อเดือนไทยแบบย่อจาก "YYYY-MM" */
export const thaiMonth = (ym: string) =>
    new Date(`${ym}-01T00:00:00+07:00`).toLocaleDateString("th-TH", { month: "short", timeZone: "Asia/Bangkok" });
