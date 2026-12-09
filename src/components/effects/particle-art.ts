import type { EffectKey } from "./effects-data";

type Layer = readonly [color: string, path: string];

// Drawn on a 24 × 24 grid. The offset shapes and ink lines give the pieces a cut-paper finish.
const ART: Record<EffectKey, readonly Layer[]> = {
    snow: [
        ["#b9b9e8", "M12 0l2 7 7-3-3 7 6 2-7 2 3 6-7-3-2 6-2-7-7 3 3-7-5-2 7-2-3-6 6 3z"],
        ["#fff7ff", "M12 3l1 7 6-4-4 6 6 1-7 1 3 5-5-4-2 6-1-6-5 3 4-5-5-1 6-1-3-5 5 3z"],
    ],
    sakura: [
        ["#a92c62", "M11 23C3 18 0 11 3 5 7 0 11 3 12 6 15-1 24 2 23 9 23 15 17 21 11 23z"],
        ["#f993b4", "M11 21C5 17 2 11 4 6 7 2 10 4 12 8 16 1 22 4 21 9 21 14 16 19 11 21z"],
        ["#ffe0cb", "M11 18Q10 13 7 9L8 9Q12 13 12 16Q15 14 17 9L18 9Q17 15 11 18z"],
    ],
    hearts: [
        ["#732044", "M12 23Q0 16 1 8Q2 0 12 7Q17-1 23 5Q27 13 12 23z"],
        ["#e24f78", "M11 20Q1 14 3 8Q5 3 12 9Q16 2 21 6Q24 12 11 20z"],
        ["#ffd4d2", "M5 10Q6 6 9 9L9 10Q7 8 6 11z"],
    ],
    lanterns: [
        ["#6c2140", "M9 1h6v3C25 6 24 17 16 19v2h-3l-1 3-1-3H8v-2C0 16 0 7 9 4z"],
        ["#e95a4c", "M10 5C5 6 3 10 5 14Q7 18 11 18Q7 12 10 5z M13 5Q16 12 13 18Q20 18 21 12Q20 6 13 5z"],
        ["#ffca74", "M11 5h1q-2 7 0 13h-1Q8 12 11 5z M8 3h8v2H8z M8 18h8v2H8z"],
    ],
    water: [
        ["#327db5", "M11 0C14 7 23 10 22 17C21 26 3 26 2 17C1 10 8 8 11 0z"],
        ["#81d8ee", "M11 4C13 9 20 12 20 17C19 23 5 24 4 17C4 12 8 10 11 4z"],
        ["#effaff", "M7 13Q3 20 12 21Q7 19 8 14z"],
    ],
    krathong: [
        ["#375c51", "M0 13l5 3 3-7 4 6 5-6 2 7 5-3-4 8Q12 25 4 21z"],
        ["#8dc297", "M3 16l5 2 1-5 3 4 4-4 1 5 4-2-2 4Q12 22 5 20z"],
        ["#b44a73", "M6 14Q4 10 7 8Q12 8 13 15Q15 8 20 9Q20 14 16 16z"],
        ["#ffd168", "M11 13V8h2v5z M12 7C8 6 13 3 13 0C17 5 14 8 12 7z"],
    ],
    halloween: [
        ["#462346", "M11 6q3-2 2-6l3 1-2 5C28 3 28 23 12 23-4 23-3 4 11 6z"],
        ["#ee875e", "M12 8C1 3-3 22 12 21 27 21 24 5 12 8z"],
        ["#ac4361", "M7 10l3 5H5z M17 10l3 5h-5z M6 16l4 1 2-1 2 1 4-1q-6 8-12 0z"],
    ],
    confetti: [
        ["#83305c", "M2 2Q9 8 22 3L18 15Q9 22 1 19z"],
        ["#ee8db8", "M4 4Q11 8 20 5L16 13Q8 19 3 17z"],
        ["#fff2c9", "M3 15Q11 15 18 8l-1 3Q10 18 3 17z"],
    ],
    stars: [
        ["#b36662", "M13 0Q14 10 24 12Q14 14 12 24Q10 14 0 12Q10 10 13 0z"],
        ["#f8cc79", "M13 3Q14 11 21 12Q14 13 12 20Q11 13 3 12Q10 11 13 3z"],
        ["#fff3c9", "M13 7l1 4 4 1-4 1-2 4-1-4-4-1 4-1z"],
    ],
    fireworks: [
        ["#b75281", "M2 22Q4 9 22 1Q17 13 2 22z"],
        ["#ffe3a2", "M5 19Q10 9 20 3Q16 11 5 19z"],
    ],
};

const paths = new Map<EffectKey, { color: string; shape: Path2D }[]>();

export function paintParticle(ctx: CanvasRenderingContext2D, effect: EffectKey, radius: number) {
    let drawing = paths.get(effect);
    if (!drawing) {
        drawing = ART[effect].map(([color, outline]) => ({ color, shape: new Path2D(outline) }));
        paths.set(effect, drawing);
    }
    ctx.scale(radius / 12, radius / 12);
    ctx.translate(-12, -12);
    for (const { color, shape } of drawing) {
        ctx.fillStyle = color;
        ctx.fill(shape);
    }
}
