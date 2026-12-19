// ตุ๊กตา mesh ของเลดี้สการ์เล็ต (แบบ Live2D ย่อส่วน)
// รูปเดียววางบนตาข่ายสามเหลี่ยม แล้วให้กระดูกแต่ละท่อนดัดภาพ: ขาถ่ายน้ำหนัก · หายใจ · ผม/กระโปรงแกว่ง
// · หูกระดิก · กะพริบตา · มือข้างที่ใกล้เมาส์โบกไปทางเมาส์
// เรียกจาก plush.ts ผ่าน options.body ← personal-mascot.tsx
// รูป public/assistant/chars/: scarlet-full.webp = ตัว (ลบปลายแขนออก เติมผมแทน) · scarlet-arms.webp = ปลายแขน+มือ 2 ข้าง (วาดทับ หมุนได้อิสระ)
// ท่าจาก plush.ts อ่านจาก doll.dataset.pose / mood (sleep, wave, hop, giggle, dizzy, thinking)

type Vec = [number, number];
/** affine 2D: x' = a x + c y + e, y' = b x + d y + f */
type Mat = [number, number, number, number, number, number];

// พิกัดกระดูกทั้งหมดวัดจากรูปต้นฉบับ 1024×1536 · รูปวางในกรอบจัตุรัส 1600 เลื่อน 288,32 (ตรงกับตัวอื่นใน crew)
const IMG_W = 1024;
const IMG_H = 1536;
const BOX = 1600;
const OX = 288;
const OY = 32;
const TEXTURE = "/assistant/chars/scarlet-full.webp";
const ARMS = "/assistant/chars/scarlet-arms.webp";
// กรอบของชิ้นแขนในรูป (x0, y0, x1, y1)
const ARM_BOX = { foreL: [316, 484, 444, 774], foreR: [532, 604, 720, 780] } as const;

// จุดข้อต่อในท่ายืนต้นฉบับ
const J = {
    pelvis: [515, 840],
    waist: [515, 830],
    neck: [512, 560],
    earL: [430, 200],
    earR: [690, 225],
    hairL: [420, 330],
    hairR: [605, 330],
    shoulderR: [650, 575],
    elbowR: [665, 738],
    shoulderL: [445, 600], // ไหล่ซ้ายซ่อนใต้ผม ใช้เป็นจุดหมุนตอนยกแขนสูง
    elbowL: [355, 752],
    ankleL: [440, 1450],
    kneeL: [462, 1160],
    hipL: [465, 990],
    ankleR: [688, 1450],
    kneeR: [625, 1165],
    hipR: [595, 990],
    eye: [470, 353],
} satisfies Record<string, Vec>;

const BONES = [
    "ground", "torso", "skirt", "head", "earL", "earR", "hairL", "hairR",
    "armR", "foreR", "foreL", "shinL", "thighL", "shinR", "thighR",
] as const;
type Bone = (typeof BONES)[number];

const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
function segmentDistance(p: Vec, a: Vec, b: Vec) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
// ใกล้เส้นกระดูกภายในรัศมี r = 1 แล้วจางลงจนหมดที่ r + feather
const near = (p: Vec, a: Vec, b: Vec, r: number, feather = 30) => 1 - smooth(r, r + feather, segmentDistance(p, a, b));

// ชั้นน้ำหนัก เรียงตามลำดับความสำคัญ: ชั้นบนจองเนื้อภาพก่อน ที่เหลือตกเป็นของลำตัว (torso)
const LAYERS: [Bone, (p: Vec) => number][] = [
    ["ground", ([, y]) => smooth(1462, 1500, y)], // พื้นรองเท้าอยู่กับที่ เท้าจึงไม่ไถล
    ["earL", (p) => near(p, J.earL, [360, 30], 70) * smooth(225, 195, p[1])],
    ["earR", (p) => near(p, J.earR, [765, 70], 70) * smooth(250, 220, p[1])],
    ["armR", (p) => near(p, J.shoulderR, J.elbowR, 40, 22) * smooth(595, 625, p[0])],
    ["shinL", (p) => near(p, J.ankleL, J.kneeL, 85, 30) * smooth(1130, 1190, p[1]) * smooth(560, 530, p[0])],
    ["shinR", (p) => near(p, J.ankleR, J.kneeR, 90, 30) * smooth(1130, 1190, p[1]) * smooth(520, 550, p[0])],
    ["thighL", (p) => near(p, J.kneeL, J.hipL, 78, 25) * smooth(975, 1015, p[1]) * smooth(560, 530, p[0])],
    ["thighR", (p) => near(p, J.kneeR, J.hipR, 78, 25) * smooth(975, 1015, p[1]) * smooth(520, 550, p[0])],
    ["skirt", ([x, y]) => smooth(805, 840, y) * (x < 420 ? smooth(1170, 1120, y) : smooth(1025, 995, y))],
    ["hairL", (p) => near(p, [400, 420], [290, 900], 105, 40) * smooth(380, 620, p[1]) * smooth(470, 430, p[0])],
    ["hairR", (p) => near(p, [640, 420], [770, 900], 105, 40) * smooth(380, 620, p[1]) * smooth(570, 610, p[0])],
    ["head", ([x, y]) => (1 - smooth(235, 300, Math.hypot(x - 515, (y - 300) * 0.9))) * smooth(610, 545, y)],
];

// ตาข่าย: ครอบเฉพาะช่วงที่มีตัว (x 170–860) ช่องละ 16px
const CELL = 16;
const GX0 = 170;
const COLS = Math.ceil((860 - GX0) / CELL);
const ROWS = Math.ceil(IMG_H / CELL);

type Mesh = { rest: Float32Array; uv: Float32Array; index: Uint16Array; bones: Uint8Array; weights: Float32Array };
let meshCache: Mesh | undefined;

// สร้างตาข่ายและน้ำหนักครั้งเดียว (แต่ละจุดเก็บกระดูกได้ 4 ท่อน)
function buildMesh(): Mesh {
    if (meshCache) return meshCache;
    const count = (COLS + 1) * (ROWS + 1);
    const rest = new Float32Array(count * 2);
    const uv = new Float32Array(count * 2);
    const full = BONES.map(() => new Float32Array(count));
    for (let row = 0, i = 0; row <= ROWS; row++)
        for (let col = 0; col <= COLS; col++, i++) {
            const p: Vec = [GX0 + col * CELL, Math.min(IMG_H, row * CELL)];
            rest.set(p, i * 2);
            uv.set([p[0] / IMG_W, p[1] / IMG_H], i * 2);
            let left = 1;
            for (const [bone, influence] of LAYERS) {
                const w = left * influence(p);
                full[BONES.indexOf(bone)]![i] = w;
                left -= w;
            }
            full[BONES.indexOf("torso")]![i] = left;
        }
    // เกลี่ยน้ำหนักกับเพื่อนบ้าน 1 รอบ ให้รอยต่อระหว่างท่อนโค้งนุ่ม ไม่ฉีก (มากกว่านี้แขนจะลากผม/เสื้อไปด้วย)
    for (let pass = 0; pass < 1; pass++)
        for (const w of full) {
            const copy = w.slice();
            for (let row = 1; row < ROWS; row++)
                for (let col = 1; col < COLS; col++) {
                    const i = row * (COLS + 1) + col;
                    w[i] = (copy[i]! * 4 + copy[i - 1]! + copy[i + 1]! + copy[i - COLS - 1]! + copy[i + COLS + 1]!) / 8;
                }
        }
    const bones = new Uint8Array(count * 4);
    const weights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
        const top = full
            .map((w, bone) => [bone, w[i]!] as const)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4);
        const sum = top.reduce((s, [, w]) => s + w, 0) || 1;
        top.forEach(([bone, w], k) => {
            bones[i * 4 + k] = bone;
            weights[i * 4 + k] = w / sum;
        });
    }
    const index = new Uint16Array(COLS * ROWS * 6);
    for (let row = 0, k = 0; row < ROWS; row++)
        for (let col = 0; col < COLS; col++) {
            const a = row * (COLS + 1) + col;
            const b = a + COLS + 1;
            index.set([a, a + 1, b, a + 1, b + 1, b], k);
            k += 6;
        }
    meshCache = { rest, uv, index, bones, weights };
    return meshCache;
}

// หมุนรอบจุด from แล้วย้ายจุดนั้นไปที่ to (ย่อ/ขยาย s ได้)
function place(from: Vec, to: Vec, angle: number, s = 1): Mat {
    const a = s * Math.cos(angle), b = s * Math.sin(angle);
    return [a, b, -b, a, to[0] - (a * from[0] - b * from[1]), to[1] - (b * from[0] + a * from[1])];
}
const apply = (m: Mat, [x, y]: Vec): Vec => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const angleOf = ([x, y]: Vec) => Math.atan2(y, x);
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));

/** สถานะที่เปลี่ยนช้า ๆ ระหว่างเฟรม (ค่อย ๆ ไล่ค่าเป้าหมาย ไม่กระตุก) */
type Motion = { wave: number; waveSide: number; aim: number; look: number; sway: number; swayVel: number; lid: number };

type Scene = {
    t: number;
    pose: string;
    mood: string;
    mouse?: Vec; // ตำแหน่งเมาส์ในพิกัดรูป
    mouseActive: boolean;
    blink: number;
};

// คำนวณท่าของกระดูกทุกท่อนในเฟรมนี้
function solve(scene: Scene, m: Motion, dt: number): Mat[] {
    const { t, pose, mood } = scene;
    const asleep = pose === "sleep";
    const ease = (from: number, to: number, rate: number) => from + (to - from) * Math.min(1, dt * rate);

    // ถ่ายน้ำหนักซ้าย-ขวา: สะโพกเลื่อน เท้าติดพื้น
    const swayTarget = asleep ? Math.sin(t * 0.5) * 3 : Math.sin(t * 0.9) * 9 + (pose === "giggle" ? Math.sin(t * 14) * 5 : 0);
    const before = m.sway;
    m.sway = ease(m.sway, swayTarget, 6);
    m.swayVel = ease(m.swayVel, (m.sway - before) / Math.max(dt, 0.001), 4);
    const bob = (1 - Math.cos(t * 1.8)) * 2 + (asleep ? 6 : 0);
    const shift: Vec = [m.sway, bob];

    // เมาส์ขยับเมื่อกี้ / ถูกทัก / กระโดด → โบกมือ · มือข้างที่ใกล้เมาส์เป็นคนโบก
    const waving = scene.mouseActive || pose === "wave" || pose === "hop";
    m.wave = ease(m.wave, waving && !asleep ? 1 : 0, waving ? 5 : 2.5);
    if (scene.mouse && scene.mouseActive) m.waveSide = ease(m.waveSide, scene.mouse[0] < 515 ? 0 : 1, 3);
    m.look = ease(m.look, scene.mouse && scene.mouseActive ? clamp((scene.mouse[0] - 515) / 700, 1) : 0, 3);

    const g: Partial<Record<Bone, Mat>> = { ground: place([0, 0], [0, 0], 0) };

    // ขา 2 ท่อน: แข้งหมุนรอบข้อเท้า ต้นขาต่อจากเข่าไปหาสะโพก · ขาข้างที่ไม่ได้รับน้ำหนักงอเข่าเข้าเล็กน้อย
    for (const side of ["L", "R"] as const) {
        const ankle = J[`ankle${side}`], knee0 = J[`knee${side}`], hip0 = J[`hip${side}`];
        const hip = add(hip0, shift);
        const relaxed = side === "L" ? Math.max(0, m.sway) : Math.max(0, -m.sway);
        const inward = side === "L" ? 1 : -1;
        const knee = add(knee0, [shift[0] * 0.45 + inward * relaxed * 0.8, shift[1] * 0.4 + relaxed * 0.3]);
        const shinTurn = angleOf(sub(knee, ankle)) - angleOf(sub(knee0, ankle));
        const thighTurn = angleOf(sub(hip, knee)) - angleOf(sub(hip0, knee0));
        const len = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        g[`shin${side}`] = place(ankle, ankle, shinTurn, len(knee, ankle) / len(knee0, ankle));
        g[`thigh${side}`] = place(knee0, knee, thighTurn, len(hip, knee) / len(hip0, knee0));
    }

    // ลำตัวเอียงสวนสะโพกนิด ๆ และหายใจ (ขยายเบา ๆ รอบเชิงกราน)
    const torsoTurn = -m.sway * 0.0035 + (mood === "thinking" ? 0.03 : 0) + (asleep ? -0.04 : 0);
    const breathe = 1 + (asleep ? 0.012 : 0.006) * Math.sin(t * (asleep ? 1.2 : 2.3));
    const torso = (g.torso = place(J.pelvis, add(J.pelvis, shift), torsoTurn, breathe));
    // กระโปรงแกว่งตามแรงเหวี่ยงของสะโพก
    g.skirt = place(J.waist, add(J.waist, shift), clamp(-m.swayVel * 0.004, 0.08) + Math.sin(t * 2.1) * 0.01);

    // หัว: เอียงช้า ๆ · หันตามเมาส์ · หลับคอพับ · มึนหมุนวน · คิดเอียงคอ
    let headLocal = Math.sin(t * 0.7) * 0.04 + m.look * 0.07;
    if (asleep) headLocal = 0.2 + Math.sin(t * 0.6) * 0.02;
    if (pose === "dizzy") headLocal = Math.sin(t * 9) * 0.12;
    if (mood === "thinking") headLocal = -0.12 + Math.sin(t * 1.4) * 0.03;
    const headTurn = torsoTurn + headLocal;
    const head = (g.head = place(J.neck, apply(torso, J.neck), headTurn));

    // หูกระดิกเป็นจังหวะ (คนละรอบกัน) · หลับหูตก · ตื่นเต้นหูสะบัด
    const twitch = (period: number, offset: number) => {
        const phase = ((t + offset) % period) / period;
        return phase > 0.85 ? Math.sin(((phase - 0.85) / 0.15) * Math.PI * 3) * 0.16 * (1 - (phase - 0.85) / 0.15) : 0;
    };
    const excited = pose === "hop" || pose === "giggle" || pose === "wave" ? Math.sin(t * 20) * 0.12 : 0;
    const droop = asleep ? 0.25 : 0;
    g.earL = place(J.earL, apply(head, J.earL), headTurn - twitch(4.6, 0) - excited - droop + m.look * 0.08);
    g.earR = place(J.earR, apply(head, J.earR), headTurn + twitch(5.4, 2.3) + excited + droop + m.look * 0.08);

    // ผมห้อยตามหัวครึ่งหนึ่ง และแกว่งช้ากว่าตัว (แรงเฉื่อย)
    for (const side of ["L", "R"] as const) {
        const pivot = J[`hair${side}`];
        const lag = clamp(-m.swayVel * 0.0025, 0.06) + Math.sin(t * 1.3 + (side === "L" ? 0 : 1.7)) * 0.02;
        g[`hair${side}`] = place(pivot, apply(head, pivot), torsoTurn + headLocal * 0.5 + lag);
    }

    // แขน: ปลายแขนเป็นชิ้นแยก (ข้างหลังเติมผมไว้แล้ว) จึงยกสูงและโบกกว้างได้โดยภาพไม่ยืด
    // ข้างที่ใกล้เมาส์: ยกศอกขึ้น ปลายแขนตั้งชี้ฟ้า เอียงไปทางเมาส์ แล้วโบกซ้าย-ขวากว้าง ๆ
    const swing = Math.sin(t * 8) * 0.5;
    const aimUp = (elbow: Vec) => {
        if (!scene.mouse || !scene.mouseActive) return 0;
        return clamp(wrap(angleOf(sub(scene.mouse, elbow)) + Math.PI / 2), 0.4);
    };
    const liftL = m.wave * (1 - m.waveSide);
    const liftR = m.wave * m.waveSide;

    // ซ้าย: ต้นแขนหมุนรอบไหล่ (ตามเข็ม = ศอกออกข้างแล้วขึ้น) → ศอกไปอยู่ระดับไหล่ มือสูงข้างหัว
    const upperL = place(J.shoulderL, apply(torso, J.shoulderL), torsoTurn + liftL * 0.95 + (asleep ? -0.08 : 0));
    const elbowL = apply(upperL, J.elbowL);
    m.aim = ease(m.aim, aimUp(elbowL), 4);
    const foreL = Math.sin(t * 1.3) * 0.04 + (asleep ? 0.2 : 0) + liftL * (-0.15 + m.aim + swing);
    g.foreL = place(J.elbowL, elbowL, torsoTurn + foreL);

    // ขวา: ต้นแขนอยู่ใน mesh กางออกได้นิดหน่อย · ปลายแขนเดิมชี้ไปซ้าย หมุนตามเข็ม ~1.2 rad = ตั้งขึ้น
    const armR = (g.armR = place(J.shoulderR, apply(torso, J.shoulderR), torsoTurn + Math.sin(t * 1.1) * 0.03 - liftR * 0.25 + (asleep ? 0.05 : 0)));
    const elbowR = apply(armR, J.elbowR);
    const foreR = Math.sin(t * 1.1 + 0.6) * 0.05 + (asleep ? -0.15 : 0) + liftR * (1.2 + aimUp(elbowR) - swing);
    g.foreR = place(J.elbowR, elbowR, torsoTurn + Math.sin(t * 1.1) * 0.03 - liftR * 0.25 + foreR);

    // เปลือกตา: กะพริบ หรือปิดค้างตอนหลับ/หัวเราะ/มึน
    const shut = asleep || pose === "giggle" || pose === "dizzy" ? 1 : scene.blink;
    m.lid = ease(m.lid, shut, 30);

    return BONES.map((bone) => g[bone] ?? torso);
}

const VERTEX = `
attribute vec2 pos; attribute vec2 uv; varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(pos, 0.0, 1.0); }`;
const FRAGMENT = `
precision mediump float; varying vec2 vUv; uniform sampler2D tex;
void main() { gl_FragColor = texture2D(tex, vUv); }`;
// เปลือกตา: วงรีสีผิวปิดจากบนลงล่าง ขอบล่างเป็นเส้นขนตา
const LID_FRAGMENT = `
precision mediump float; varying vec2 vUv; uniform float lid;
void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float inside = 1.0 - smoothstep(0.85, 1.0, length(p));
    float edge = -1.0 + 2.0 * lid;
    float cover = inside * (1.0 - smoothstep(edge - 0.02, edge + 0.06, p.y));
    float lash = inside * (1.0 - smoothstep(0.0, 0.18, abs(p.y - edge))) * step(0.05, lid);
    vec3 skin = vec3(0.996, 0.80, 0.82);
    vec3 dark = vec3(0.23, 0.11, 0.14);
    float a = max(cover, lash);
    gl_FragColor = vec4(mix(skin, dark, lash / max(a, 0.001)) * a, a);
}`;

function compile(gl: WebGLRenderingContext, vertex: string, fragment: string) {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
}

/** วางตุ๊กตา mesh ลงใน doll ของ plush.ts · คืน destroy() สำหรับตอนเปลี่ยนตัว/ออกจากหน้า */
export function mountScarletRig(doll: HTMLElement): { destroy(): void } {
    const canvas = document.createElement("canvas");
    canvas.className = "vz-mesh";
    canvas.setAttribute("aria-hidden", "true");
    doll.appendChild(canvas);
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
    const image = new Image();
    image.src = TEXTURE;
    const armsImage = new Image();
    armsImage.src = ARMS;

    // ไม่มี WebGL → แสดงรูปนิ่งแทน
    if (!gl) {
        canvas.remove();
        image.className = "vz-mesh";
        image.alt = "";
        Object.assign(image.style, {
            left: (OX / BOX) * 100 + "%",
            top: (OY / BOX) * 100 + "%",
            width: (IMG_W / BOX) * 100 + "%",
            height: (IMG_H / BOX) * 100 + "%",
        });
        armsImage.className = "vz-mesh";
        armsImage.alt = "";
        armsImage.style.cssText = image.style.cssText;
        doll.append(image, armsImage);
        return {
            destroy() {
                image.remove();
                armsImage.remove();
            },
        };
    }

    const mesh = buildMesh();
    const count = mesh.rest.length / 2;
    const program = compile(gl, VERTEX, FRAGMENT);
    const lidProgram = compile(gl, VERTEX, LID_FRAGMENT);
    const posBuffer = gl.createBuffer();
    const uvBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    const lidBuffer = gl.createBuffer();
    const lidUv = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uv, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, lidUv);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const armQuad = gl.createBuffer();
    const armUv = gl.createBuffer();
    // อัปโหลดรูปเป็น texture เมื่อโหลดเสร็จ · วาดเมื่อครบทั้ง 2 รูป
    let pending = 2;
    const upload = (img: HTMLImageElement) => {
        const texture = gl.createTexture();
        img.onload = () => {
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            for (const [key, value] of [
                [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
                [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
                [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
                [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
            ])
                gl.texParameteri(gl.TEXTURE_2D, key!, value!);
            if (--pending === 0) frame(performance.now());
        };
        return texture;
    };
    const bodyTexture = upload(image);
    const armsTexture = upload(armsImage);

    const positions = new Float32Array(count * 2);
    const lidCorners = new Float32Array(8);
    // พิกัดรูป → clip space ของกรอบจัตุรัส
    const toClip = (x: number, y: number, out: Float32Array, i: number) => {
        out[i] = ((x + OX) / BOX) * 2 - 1;
        out[i + 1] = 1 - ((y + OY) / BOX) * 2;
    };

    const motion: Motion = { wave: 0, waveSide: 0, aim: 0, look: 0, sway: 0, swayVel: 0, lid: 0 };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let mouse: Vec | undefined;
    let mouseAt = -1e9;
    let nextBlink = 2000;
    let blinkUntil = 0;
    let last = performance.now();
    let raf = 0;
    let visible = true;

    function draw(mats: Mat[]) {
        const { rest, bones, weights } = mesh;
        for (let i = 0; i < count; i++) {
            const x = rest[i * 2]!, y = rest[i * 2 + 1]!;
            let px = 0, py = 0;
            for (let k = 0; k < 4; k++) {
                const w = weights[i * 4 + k]!;
                if (!w) continue;
                const m = mats[bones[i * 4 + k]!]!;
                px += w * (m[0] * x + m[2] * y + m[4]);
                py += w * (m[1] * x + m[3] * y + m[5]);
            }
            toClip(px, py, positions, i * 2);
        }
        gl!.viewport(0, 0, canvas.width, canvas.height);
        gl!.clearColor(0, 0, 0, 0);
        gl!.clear(gl!.COLOR_BUFFER_BIT);
        gl!.enable(gl!.BLEND);
        gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);

        const bind = (prog: WebGLProgram, buffer: WebGLBuffer | null, name: string) => {
            const loc = gl!.getAttribLocation(prog, name);
            gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
            gl!.enableVertexAttribArray(loc);
            gl!.vertexAttribPointer(loc, 2, gl!.FLOAT, false, 0, 0);
        };
        gl!.useProgram(program);
        gl!.bindTexture(gl!.TEXTURE_2D, bodyTexture);
        gl!.bindBuffer(gl!.ARRAY_BUFFER, posBuffer);
        gl!.bufferData(gl!.ARRAY_BUFFER, positions, gl!.DYNAMIC_DRAW);
        bind(program, posBuffer, "pos");
        bind(program, uvBuffer, "uv");
        gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl!.drawElements(gl!.TRIANGLES, mesh.index.length, gl!.UNSIGNED_SHORT, 0);

        // เปลือกตาติดไปกับหัว
        if (motion.lid > 0.02) {
            const head = mats[BONES.indexOf("head")]!;
            const [ex, ey] = J.eye;
            [[-36, -30], [36, -30], [-36, 28], [36, 28]].forEach(([dx, dy], k) => {
                const [x, y] = apply(head, [ex + dx!, ey + dy!]);
                toClip(x, y, lidCorners, k * 2);
            });
            gl!.useProgram(lidProgram);
            gl!.bindBuffer(gl!.ARRAY_BUFFER, lidBuffer);
            gl!.bufferData(gl!.ARRAY_BUFFER, lidCorners, gl!.DYNAMIC_DRAW);
            bind(lidProgram, lidBuffer, "pos");
            bind(lidProgram, lidUv, "uv");
            gl!.uniform1f(gl!.getUniformLocation(lidProgram, "lid"), motion.lid);
            gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        }

        // ปลายแขน 2 ข้าง: สี่เหลี่ยมละชิ้น หมุนตามกระดูกของตัวเอง วาดทับบนสุด
        gl!.useProgram(program);
        gl!.bindTexture(gl!.TEXTURE_2D, armsTexture);
        for (const bone of ["foreL", "foreR"] as const) {
            const [x0, y0, x1, y1] = ARM_BOX[bone];
            const m = mats[BONES.indexOf(bone)]!;
            const corners: Vec[] = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
            const quad = new Float32Array(8);
            corners.forEach((c, k) => {
                const [x, y] = apply(m, c);
                toClip(x, y, quad, k * 2);
            });
            gl!.bindBuffer(gl!.ARRAY_BUFFER, armQuad);
            gl!.bufferData(gl!.ARRAY_BUFFER, quad, gl!.DYNAMIC_DRAW);
            bind(program, armQuad, "pos");
            gl!.bindBuffer(gl!.ARRAY_BUFFER, armUv);
            gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(corners.flatMap(([x, y]) => [x / IMG_W, y / IMG_H])), gl!.DYNAMIC_DRAW);
            bind(program, armUv, "uv");
            gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        }
    }

    function frame(now: number) {
        raf = 0;
        if (pending) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (now > nextBlink) {
            blinkUntil = now + 140;
            nextBlink = now + 2600 + Math.random() * 3200;
        }
        const still = reduced.matches;
        const scene: Scene = {
            t: still ? 0 : now / 1000,
            pose: doll.dataset.pose ?? "rest",
            mood: doll.dataset.mood ?? "idle",
            mouse,
            mouseActive: !still && now - mouseAt < 1400,
            blink: !still && now < blinkUntil ? 1 : 0,
        };
        draw(solve(scene, motion, still ? 1 : dt));
        // ลดการเคลื่อนไหว = วาดภาพนิ่งครั้งเดียว · ออกนอกจอ = หยุดวาด
        if (!still && visible) raf = requestAnimationFrame(frame);
    }
    const resume = () => {
        if (!raf) raf = requestAnimationFrame(frame);
    };

    // ความคมตามขนาดจริงบนจอ
    const resize = new ResizeObserver(() => {
        const ratio = Math.min(2, devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
        resume();
    });
    resize.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
        visible = entry?.isIntersecting ?? true;
        if (visible) resume();
    });
    seen.observe(canvas);
    // เมาส์ทั้งหน้า → แปลงเป็นพิกัดรูป (ให้มือโบกตาม)
    const controller = new AbortController();
    window.addEventListener(
        "pointermove",
        (e) => {
            if (e.pointerType !== "mouse") return;
            const r = canvas.getBoundingClientRect();
            if (!r.width) return;
            mouse = [((e.clientX - r.left) / r.width) * BOX - OX, ((e.clientY - r.top) / r.height) * BOX - OY];
            mouseAt = performance.now();
            if (reduced.matches) resume();
        },
        { signal: controller.signal },
    );
    reduced.addEventListener("change", resume, { signal: controller.signal });

    return {
        destroy() {
            cancelAnimationFrame(raf);
            controller.abort();
            resize.disconnect();
            seen.disconnect();
            gl.getExtension("WEBGL_lose_context")?.loseContext();
            canvas.remove();
        },
    };
}
