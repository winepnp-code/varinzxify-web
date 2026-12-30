"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { onCelebrate } from "./celebrate";
import type { CelebrateConfig, EffectKey, EffectStyle } from "./effects-data";

// โหลดตัววาดเมื่อมีเรื่องให้ฉลองเท่านั้น
const CelebrationCanvas = dynamic(() => import("./celebration-canvas"), { ssr: false });

/** รอฟัง celebrate() แล้วเล่นลายที่แอดมินเลือก 1 รอบ ← festive-effects.tsx */
export default function CelebrateLayer({ config, style }: { config: CelebrateConfig; style?: EffectStyle }) {
    const [show, setShow] = useState<{ effect: EffectKey; n: number } | null>(null);
    useEffect(
        () =>
            onCelebrate((event) => {
                const { enabled, effect } = config[event];
                if (enabled) setShow((last) => ({ effect, n: (last?.n ?? 0) + 1 }));
            }),
        [config],
    );
    if (!show) return null;
    return <CelebrationCanvas key={show.n} effect={show.effect} style={style} onDone={() => setShow(null)} />;
}
