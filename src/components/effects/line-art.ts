import type { EffectKey } from "./effects-data";

// ลายเส้น SVG วาดเองบนกริด 24×24 ใช้เส้นเดียวกันทั้งตัวอย่างและหน้าร้าน
const outlines = {
    snow: "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1 1-4M16 19l1-4 4-1M3 14l4 1 1 4M16 5l1 4 4 1",
    christmas_tree: "M12 1v4m-2-2h4M12 6l5 6h-3l5 6H5l5-6H7zM10 18v4h4v-4M12 10v.2m-.8 5v.2m3.7-.8v.2m-6.2 1.3v.2",
    sakura: "M12 10C9 8 7 5 9 3l3 2 3-2c2 2 0 5-3 7 4-3 8-2 9 1l-3 1 1 3c-3 2-6 0-7-3 2 4 0 8-3 9l-1-3-3 1c-2-3 0-6 5-7-5 2-9-1-8-4l3 1 1-3c3 0 5 2 6 4z",
    hearts: "M12 21 4 13C-1 7 6 2 12 8c6-6 13-1 8 5z",
    fireworks: "M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3M12 10l2 2-2 2-2-2z",
    lanterns:
        "M8 3h8M8 19h8m-4 0v3m-3-3v2m6-2v2M8 5h8c8 4 8 9 0 12H8C0 14 0 9 8 5zm2 0c-3 4-3 8 0 12m4-12c3 4 3 8 0 12",
    water: "M12 3c2 5 6 8 6 12a6 6 0 0 1-12 0c0-4 4-7 6-12zm-3 13c0 2 1 3 3 3M3 5l2 4m16-4-2 4",
    krathong: "M2 14l5 3 2-5 3 4 3-4 2 5 5-3-3 6H5zM12 12V8m0-1C9 6 11 4 12 2c2 2 3 5 0 5zM3 22h18",
    halloween: "M4 20v-9a8 8 0 0 1 16 0v9l-4-3-4 3-4-3zM9 10v1m6-1v1m-5 3q2 2 4 0",
    confetti: "M4 13l7 7-9 2zm9 0 4-4M10 8l1-5m7 13 4-1m-4-12 2 2",
    stars: "M12 2q1 8 9 10-8 1-9 9-1-8-9-9 8-2 9-10zM20 2v4m-2-2h4",
    bows: "M10 10C6 5 3 4 3 9v5c0 4 5 1 7-1m4-3c4-5 7-6 7-1v5c0 4-5 1-7-1m-4-3h4v4h-4zm1 4-4 7 4-1m2-6 4 7-4-1",
    butterflies:
        "M12 8v12m0-12-3-4m3 4 3-4m-3 10C7 4 1 5 2 11q1 4 6 3c-6 2-4 8 0 6q3-1 4-6zm0 0c5-10 11-9 10-3q-1 4-6 3c6 2 4 8 0 6q-3-1-4-6z",
    bubbles: "M19 14a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM8 14a4 4 0 0 1 4-4m10-5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
    flowers: "M12 8c-4-8-10 1-4 4-7 2-3 10 3 5 0 7 9 5 6-2 7 1 8-8 1-8 1-6-8-7-6 1zm2 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
    moon: "M20 16A9 9 0 0 1 9 4a9 9 0 1 0 11 12zm-2-14v8m-4-4h8",
    clouds: "M7 18a5 5 0 0 1-1-10 6 6 0 0 1 11 2 4 4 0 0 1 1 8z",
    royal: "m4 6 4-3h8l4 3-8 14zm0 0h16M8 3l4 17 4-17",
    heart_pulse: "M12 21 4 13C-1 7 6 2 12 8c6-6 13-1 8 5zm-6-8h3l2-3 2 5 2-2h3",
    cats: "M4 12V4l5 4h6l5-4v8c0 10-16 10-16 0zm5 1v1m6-1v1m-5 3 2 1 2-1",
    rabbits: "M8 10c-5-12 3-12 3-1h2c0-11 8-11 3 1 9 5 4 12-4 12s-13-7-4-12zm1 5v1m6-1v1m-4 2h2",
    bears: "M6 8C-1 7 3 0 8 5a11 11 0 0 1 8 0c5-5 9 2 2 3 6 8 0 13-6 13S0 16 6 8zm3 5v1m6-1v1m-4 3h2",
    paws: "M5 17c0-3 4-7 7-7s7 4 7 7c0 5-5 2-7 2s-7 3-7-2zM2 10l1 2m4-8 1 3m4-4v3m5-2-1 3m6 3-1 2",
    bubble_burst: "M18 11a6 6 0 1 1-6-6m4-2 2-2m1 6 3-1m-2 5 3 1m-8-8-1-3",
    foxes: "M3 3l5 4h8l5-4v9l-9 9-9-9zM3 12l6 2 3 7 3-7 6-2M8.5 11v.3M15.5 11v.3",
    coins: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM10 8v8h3a2 2 0 0 0 0-4 2 2 0 0 0 0-4h-3m0 4h3M12 6v2m0 8v2",
    crown: "m3 7 5 4 4-6 4 6 5-4-2 11H5zM6 21h12",
};

type Shape = keyof typeof outlines;
const groups: Partial<Record<EffectKey, Shape[]>> = {
    bows: ["bows", "hearts"],
    flowers: ["flowers", "stars"],
    pets: ["cats", "rabbits", "paws"],
    moon: ["moon", "stars"],
    clouds: ["clouds", "bubbles"],
    royal: ["royal", "crown", "stars"],
    mix: Object.keys(outlines) as Shape[],
};
const paths = new Map<Shape, Path2D>();
const pastel = ["#e97aa6", "#9c94e8", "#61afbd", "#cf985c", "#d783ac"];

export function effectOutlines(effect: EffectKey) {
    return (effect === "mix" ? (["stars", "hearts", "bows"] as const) : (groups[effect] ?? [effect as Shape])).map(
        (key) => outlines[key],
    );
}

export function paintLine(
    ctx: CanvasRenderingContext2D,
    effect: EffectKey,
    size: number,
    seed: number,
    color?: string,
) {
    const group = groups[effect];
    const fallback = Object.hasOwn(outlines, effect) ? (effect as Shape) : "stars";
    const key = (group && group[seed % group.length]) ?? fallback;
    let path = paths.get(key);
    if (!path) {
        path = new Path2D(outlines[key]);
        paths.set(key, path);
    }
    ctx.scale(size / 24, size / 24);
    ctx.translate(-12, -12);
    ctx.strokeStyle = color ?? pastel[seed % pastel.length] ?? pastel[0]!;
    ctx.lineWidth = Math.max(1.35, 19 / size);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
}
