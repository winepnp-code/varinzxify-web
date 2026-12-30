import type { CSSProperties } from "react";

import type { BackgroundPattern, EffectStyle } from "./effects-data";
import { effectOutlines } from "./line-art";

/** กระเบื้องลาย 1 แผ่น (SVG เล็ก ๆ ในตัว ไม่ต้องโหลดรูป) → ใช้เป็น mask แล้วเติมสีตามธีม */
function tile(pattern: BackgroundPattern["pattern"]) {
    if (pattern === "dots")
        return {
            size: 26,
            body: '<circle cx="13" cy="13" r="1.8"/>',
        };
    const shapes = effectOutlines(pattern);
    const at = (path: string, x: number, y: number, turn: number) =>
        `<path transform="translate(${x} ${y}) rotate(${turn} 12 12) scale(1.1)" d="${path}" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    return { size: 132, body: at(shapes[0]!, 18, 18, -12) + at(shapes[1] ?? shapes[0]!, 84, 84, 14) };
}

/**
 * ลายพื้นหลังจาง ๆ หลังเนื้อหาหน้าร้าน (นิ่ง ไม่กินเครื่อง) ← festive-effects.tsx · พรีวิวใน admin/effects-editor.tsx
 * สีตาม --primary ของธีม หรือสีที่เลือกเอง · ความเข้ม 3–20% (API จำกัดไว้)
 */
export default function StorePattern({
    background,
    style,
    preview = false,
}: {
    background: BackgroundPattern;
    style?: EffectStyle;
    preview?: boolean;
}) {
    const { size, body } = tile(background.pattern);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${body}</svg>`;
    const mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    const css: CSSProperties = {
        backgroundColor: style?.palette === "custom" ? style.color : "var(--primary)",
        opacity: background.opacity / 100,
        maskImage: mask,
        WebkitMaskImage: mask,
    };
    return (
        <div
            aria-hidden="true"
            data-store-pattern
            style={css}
            className={`pointer-events-none inset-0 ${preview ? "absolute" : "fixed z-[-1]"}`}
        />
    );
}
