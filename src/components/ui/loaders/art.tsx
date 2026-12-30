import { useId, type CSSProperties, type ReactNode } from "react";

/**
 * ภาพของตัวโหลดที่วาดหลายชั้น (registry.ts ที่ตั้ง art: true)
 * - ใช้โดย <Loader> (loader.tsx) · สีและการเคลื่อนไหวอยู่ใน art.css
 * - ไม่มีไอคอน/โลโก้ร้าน ใช้สีธีมล้วน จึงใช้ได้กับทุกร้าน
 */
export function LoaderArt({ kind }: { kind: string }) {
    // id ของสีไล่ใน SVG ต้องไม่ซ้ำ เพราะหน้าเดียวมีตัวโหลดได้หลายตัว
    const id = useId();
    const Art = ARTS[kind];
    return Art ? (
        <span className="vz-ld-art" aria-hidden="true">
            <Art id={id} />
        </span>
    ) : null;
}

/** กลีบดอกไม้ n กลีบ วนสีพาสเทล 3 สี */
const petals = (n: number) =>
    Array.from({ length: n }, (_, i) => (
        <span key={i} className="pt" style={{ "--i": i, "--c": `var(--ld-${(i % 3) + 1})` } as CSSProperties}>
            <i />
        </span>
    ));

function Bloom() {
    return (
        <>
            <i className="halo" />
            <span className="rot">{petals(8)}</span>
            <span className="rot in">{petals(6)}</span>
            <i className="core" />
        </>
    );
}

function Gyro() {
    return (
        <>
            <i className="halo" />
            <i className="core" />
            <i className="g g1" />
            <i className="g g2" />
            <i className="g g3" />
            <i className="star s1" />
            <i className="star s2" />
        </>
    );
}

function Orb() {
    return (
        <>
            <i className="shade" />
            <span className="ball">
                <i />
                <i />
                <i />
                <i />
                <i />
            </span>
            <span className="bx">
                <i />
            </span>
            <span className="bx b2">
                <i />
            </span>
        </>
    );
}

/** เส้นเลขแปดแนวนอน */
const INFINITY =
    "M75 50C62 28 48 18 33 18a32 32 0 0 0 0 64C48 82 62 72 75 50S102 18 117 18a32 32 0 0 1 0 64C102 82 88 72 75 50Z";

function Ribbon({ id }: { id: string }) {
    return (
        <svg viewBox="0 0 150 100">
            <defs>
                <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="10" y1="20" x2="140" y2="80">
                    <stop style={{ stopColor: "var(--ld-a)" }} />
                    <stop offset="0.35" style={{ stopColor: "var(--ld-1)" }} />
                    <stop offset="0.62" style={{ stopColor: "var(--ld-2)" }} />
                    <stop offset="1" style={{ stopColor: "var(--ld-3)" }} />
                </linearGradient>
            </defs>
            {["t", "r", "w", "d"].map((layer) => (
                <path
                    key={layer}
                    className={layer}
                    pathLength={100}
                    d={INFINITY}
                    stroke={layer === "r" ? `url(#${id})` : undefined}
                />
            ))}
        </svg>
    );
}

/** ของที่กระโดดลงถุง: แอป เกม ฟอนต์ */
const ITEMS: { x: number; r: number; fill: string; icon: ReactNode }[] = [
    { x: -26, r: -24, fill: "var(--ld-b)", icon: <path d="M46.5 22.500v11l9-5.500z" fill="white" /> },
    {
        x: 24,
        r: 20,
        fill: "var(--ld-a)",
        icon: (
            <>
                <path d="M44 28h6M47 25v6" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="54" cy="26.5" r="1.5" fill="white" />
                <circle cx="56.5" cy="29.5" r="1.5" fill="white" />
            </>
        ),
    },
    {
        x: -20,
        r: 18,
        fill: "var(--success)",
        icon: (
            <path
                d="m44 34 5.5-13h1L56 34M46 30h8"
                stroke="white"
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        ),
    },
];

function Bag({ id }: { id: string }) {
    const ink = { "--ink": "color-mix(in oklab, var(--ld-a) 30%, black)" } as CSSProperties;
    return (
        <svg viewBox="0 0 100 100" style={ink}>
            <defs>
                <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
                    <stop style={{ stopColor: "var(--ld-1)" }} />
                    <stop offset="0.55" style={{ stopColor: "var(--ld-2)" }} />
                    <stop offset="1" style={{ stopColor: "var(--ld-3)" }} />
                </linearGradient>
                <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="white" stopOpacity="0.75" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                </linearGradient>
            </defs>
            <path
                d="M36 48V38a14 14 0 0 1 28 0v10"
                fill="none"
                strokeWidth="4.5"
                strokeLinecap="round"
                style={{ stroke: "var(--ld-a)" }}
            />
            {ITEMS.map((item, i) => (
                <g
                    key={i}
                    className={`it i${i + 1}`}
                    style={{ "--x": `${item.x}px`, "--r": `${item.r}deg` } as CSSProperties}
                >
                    <rect x="38" y="16" width="24" height="24" rx="7" style={{ fill: item.fill }} />
                    <rect x="38" y="16" width="24" height="11" rx="7" fill={`url(#${id}s)`} />
                    {item.icon}
                </g>
            ))}
            <g className="body">
                <path
                    d="M22 45h56a4 4 0 0 1 4 3.600l4 41a7 7 0 0 1-7 7.400H21a7 7 0 0 1-7-7.400l4-41a4 4 0 0 1 4-3.600Z"
                    fill={`url(#${id}b)`}
                />
                <path
                    d="M22 45h56a4 4 0 0 1 4 3.600l1 10.400q-33 9-66 0l1-10.400a4 4 0 0 1 4-3.600Z"
                    fill={`url(#${id}s)`}
                />
                <g className="eye">
                    <circle cx="38" cy="68" r="3.6" style={{ fill: "var(--ink)" }} />
                    <circle cx="62" cy="68" r="3.6" style={{ fill: "var(--ink)" }} />
                    <circle cx="39.2" cy="66.8" r="1.2" fill="white" />
                    <circle cx="63.2" cy="66.8" r="1.2" fill="white" />
                </g>
                <path
                    d="M44 75q6 6 12 0"
                    fill="none"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    style={{ stroke: "var(--ink)" }}
                />
                <ellipse
                    cx="31"
                    cy="76"
                    rx="4.5"
                    ry="2.8"
                    style={{ fill: "color-mix(in oklab, var(--destructive) 45%, white)" }}
                    opacity="0.6"
                />
                <ellipse
                    cx="69"
                    cy="76"
                    rx="4.5"
                    ry="2.8"
                    style={{ fill: "color-mix(in oklab, var(--destructive) 45%, white)" }}
                    opacity="0.6"
                />
            </g>
        </svg>
    );
}

/** key ต้องตรงกับ registry.ts */
const ARTS: Record<string, (props: { id: string }) => ReactNode> = {
    bloom: Bloom,
    gyro: Gyro,
    orb: Orb,
    ribbon: Ribbon,
    bag: Bag,
};
