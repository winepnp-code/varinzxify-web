/** "2 นาทีที่แล้ว" แบบสั้น */
export function timeAgo(iso: string, now = Date.now()) {
    const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
    if (s < 60) return "เมื่อสักครู่";
    const m = Math.round(s / 60);
    if (m < 60) return `${m} นาทีที่แล้ว`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} ชม.ที่แล้ว`;
    const d = Math.round(h / 24);
    return d < 30 ? `${d} วันที่แล้ว` : new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short" });
}
