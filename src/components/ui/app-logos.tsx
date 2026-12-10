import type { SVGProps } from "react";
import {
    type SimpleIcon,
    siApple,
    siApplemusic,
    siAppletv,
    siBilibili,
    siClaude,
    siCrunchyroll,
    siDeezer,
    siDropbox,
    siDuolingo,
    siEpicgames,
    siFigma,
    siGooglegemini,
    siGoogledrive,
    siGoogleplay,
    siGrammarly,
    siHbomax,
    siIcloud,
    siNetflix,
    siNotion,
    siPerplexity,
    siPlaystation,
    siPubg,
    siRiotgames,
    siRoblox,
    siSoundcloud,
    siSpotify,
    siSteam,
    siTidal,
    siTinder,
    siTwitch,
    siValorant,
    siYoutubemusic,
    siZoom,
} from "simple-icons";

/**
 * โลโก้แอปสำหรับสินค้า (เลือกที่หลังบ้าน → products.icon / categories.icon เป็น brand:<ชื่อ>)
 * - โลโก้จริงจาก simple-icons (ใช้ได้ฟรี CC0) import ทีละตัว เพื่อไม่ให้ไฟล์หน้าเว็บใหญ่
 * - แอปที่ simple-icons ไม่มี → ป้ายตัวอักษร (LETTER_LOGOS) บนสีแบรนด์
 * - แอปที่ไม่อยู่ในนี้ทั้งหมด → เจ้าของอัปโหลดรูปโลโก้เองที่หน้าแก้สินค้า (ระบบรูปสินค้าเดิม)
 * ต่อเข้าชุดไอคอนที่ app-icon.tsx · สีอยู่ที่ APP_LOGO_COLORS
 */
type P = SVGProps<SVGSVGElement>;

/** ทำคอมโพเนนต์ SVG จากข้อมูล simple-icons (สีตามตัวอักษร currentColor) */
function fromSimple(icon: SimpleIcon) {
    const Logo = (p: P) => (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
            <path d={icon.path} />
        </svg>
    );
    Logo.displayName = `Logo(${icon.title})`;
    return Logo;
}

/** ป้ายตัวอักษรสำหรับแอปที่ไม่มีโลโก้ใน simple-icons */
function letters(text: string) {
    const size = text.length <= 1 ? 15 : text.length === 2 ? 11.5 : text.length === 3 ? 8.5 : 7;
    const Logo = (p: P) => (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
            <text
                x="12"
                y="12"
                dominantBaseline="central"
                textAnchor="middle"
                fontSize={size}
                fontWeight={800}
                fontFamily="system-ui, sans-serif"
            >
                {text}
            </text>
        </svg>
    );
    Logo.displayName = `Letters(${text})`;
    return Logo;
}

const SIMPLE: Record<string, SimpleIcon> = {
    netflix: siNetflix,
    spotify: siSpotify,
    "youtube-music": siYoutubemusic,
    "hbo-max": siHbomax,
    "apple-tv": siAppletv,
    "apple-music": siApplemusic,
    apple: siApple,
    icloud: siIcloud,
    "google-play": siGoogleplay,
    "google-drive": siGoogledrive,
    gemini: siGooglegemini,
    claude: siClaude,
    perplexity: siPerplexity,
    bilibili: siBilibili,
    crunchyroll: siCrunchyroll,
    tidal: siTidal,
    deezer: siDeezer,
    soundcloud: siSoundcloud,
    duolingo: siDuolingo,
    grammarly: siGrammarly,
    notion: siNotion,
    figma: siFigma,
    zoom: siZoom,
    dropbox: siDropbox,
    tinder: siTinder,
    twitch: siTwitch,
    steam: siSteam,
    "epic-games": siEpicgames,
    playstation: siPlaystation,
    roblox: siRoblox,
    pubg: siPubg,
    valorant: siValorant,
    "riot-games": siRiotgames,
};

/** แอปที่ไม่มีใน simple-icons: ชื่อ → [ตัวอักษร, สีแบรนด์] */
const LETTER_LOGOS: Record<string, [string, string]> = {
    "disney-plus": ["D+", "#113ccf"],
    "prime-video": ["prime", "#1a98ff"],
    chatgpt: ["GPT", "#10a37f"],
    canva: ["C", "#00c4cc"],
    iqiyi: ["iQ", "#00be06"],
    viu: ["viu", "#f5b400"],
    wetv: ["WeTV", "#ff6022"],
    trueid: ["ID", "#e3001b"],
    "microsoft-365": ["365", "#d83b01"],
    adobe: ["Ai", "#fa0f00"],
    capcut: ["CC", "#111111"],
    garena: ["G", "#e2231a"],
    "free-fire": ["FF", "#f39c12"],
    rov: ["RoV", "#c9a227"],
    "mobile-legends": ["ML", "#1f6fd1"],
    "genshin-impact": ["GI", "#5b8bd6"],
    xbox: ["X", "#107c10"],
    nintendo: ["N", "#e60012"],
};

export const APP_LOGOS: Record<string, (p: P) => React.JSX.Element> = {
    ...Object.fromEntries(Object.entries(SIMPLE).map(([k, v]) => [k, fromSimple(v)])),
    ...Object.fromEntries(Object.entries(LETTER_LOGOS).map(([k, [t]]) => [k, letters(t)])),
};

/** สีแบรนด์ของโลโก้แอป (ใช้เป็นสีโลโก้บนพื้นอ่อน — product-logo.tsx) */
export const APP_LOGO_COLORS: Record<string, string> = {
    ...Object.fromEntries(Object.entries(SIMPLE).map(([k, v]) => [k, `#${v.hex}`])),
    ...Object.fromEntries(Object.entries(LETTER_LOGOS).map(([k, [, c]]) => [k, c])),
};
