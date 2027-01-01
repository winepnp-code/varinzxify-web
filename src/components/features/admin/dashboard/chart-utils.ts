import { formatTHB } from "@/lib/validators/money";

/**
 * เครื่องมือเล็กๆ ของกราฟ Dashboard หลังบ้าน (components/features/admin/dashboard/*)
 * กราฟทั้งหมดเป็น SVG ล้วน ไม่ใช้ไลบรารีกราฟ (เบา + เรนเดอร์ฝั่งเซิร์ฟเวอร์)
 */

/** สีกราฟ 1–10 (ผสมจาก token ธีมใน dashboard.css → เปลี่ยนตามธีม/โหมดมืด) */
export const chartColor = (i: number) => `var(--vz-c${(i % 10) + 1})`;

/** เงินสตางค์ → "฿1,234" (รองรับค่าติดลบ เช่น กำไรขาดทุน) */
export const money = (satang: number) => (satang < 0 ? `-${formatTHB(-satang)}` : formatTHB(satang));

/** เงินแบบย่อสำหรับแกนกราฟ: ฿1.2K / ฿3.4M */
export const moneyShort = (satang: number) =>
    "฿" + new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(satang / 100);

/** % เปลี่ยนแปลง (ไม่มีฐาน = null) */
export const changePct = (now: number, before: number | null | undefined) =>
    before ? ((now - before) / Math.abs(before)) * 100 : null;

/**
 * เส้นโค้งผ่านทุกจุดแบบ monotone (Fritsch–Carlson) สำหรับกราฟเส้น/กราฟคลื่น
 * ต่างจากโค้งธรรมดาตรงที่ "ไม่พุ่งเกินจุดข้อมูล" → เส้นไม่จมใต้ ฿0 และไม่โด่งเกินยอดจริง
 */
export function smoothPath(points: [number, number][]): string {
    const n = points.length;
    if (n === 0) return "";
    const f = (v: number) => Number(v.toFixed(1));
    if (n === 1) return `M${f(points[0]![0])} ${f(points[0]![1])}`;
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    // ความชันระหว่างจุด
    const dx = xs.slice(1).map((x, i) => x - xs[i]!);
    const sl = ys.slice(1).map((y, i) => (y - ys[i]!) / (dx[i]! || 1));
    // ความชันที่แต่ละจุด (ถ้าขึ้น/ลงสลับกันหรือแบน = 0 → ไม่พุ่งเกิน)
    const m = points.map((_, i) => {
        if (i === 0) return sl[0]!;
        if (i === n - 1) return sl[n - 2]!;
        const a = sl[i - 1]!;
        const b = sl[i]!;
        if (a * b <= 0) return 0;
        const w1 = 2 * dx[i]! + dx[i - 1]!;
        const w2 = dx[i]! + 2 * dx[i - 1]!;
        return (w1 + w2) / (w1 / a + w2 / b);
    });
    let d = `M${f(xs[0]!)} ${f(ys[0]!)}`;
    for (let i = 0; i < n - 1; i++) {
        const h = dx[i]! / 3;
        d += ` C${f(xs[i]! + h)} ${f(ys[i]! + m[i]! * h)} ${f(xs[i + 1]! - h)} ${f(ys[i + 1]! - m[i + 1]! * h)} ${f(xs[i + 1]!)} ${f(ys[i + 1]!)}`;
    }
    return d;
}

/** ชื่อเดือนไทยแบบย่อจาก "YYYY-MM" */
export const thaiMonth = (ym: string) =>
    new Date(`${ym}-01T00:00:00+07:00`).toLocaleDateString("th-TH", { month: "short", timeZone: "Asia/Bangkok" });
