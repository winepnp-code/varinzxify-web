import type { SVGProps } from "react";

/**
 * ไอคอนแบรนด์แบบย่อ (วาดเอง ไม่ต้องโหลดไลบรารี) — สีแบรนด์อยู่ที่ BRAND_COLORS
 * ใช้กับช่องทางติดต่อ: LINE Facebook Messenger Instagram TikTok Discord Telegram X YouTube
 */
type P = SVGProps<SVGSVGElement>;
const Svg = ({ children, ...p }: P) => (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
        {children}
    </svg>
);

export const LineIcon = (p: P) => (
    <Svg {...p}>
        <path d="M12 3C6.5 3 2 6.6 2 11.1c0 4 3.6 7.4 8.4 8 .3.1.8.2.9.5.1.3.1.7 0 1l-.1.9c0 .3-.2 1 .9.5s6-3.5 8.2-6.1c1.5-1.7 2.2-3.4 2.2-5.3C22 6.6 17.5 3 12 3z" />
        <path
            fill="#fff"
            d="M7.2 13.4H5.3a.5.5 0 0 1-.5-.5V9a.5.5 0 0 1 1 0v3.4h1.4a.5.5 0 0 1 0 1zm2 -.5a.5.5 0 0 1-1 0V9a.5.5 0 0 1 1 0zm4.6 0a.5.5 0 0 1-.9.3l-2-2.7v2.4a.5.5 0 0 1-1 0V9a.5.5 0 0 1 .9-.3l2 2.7V9a.5.5 0 0 1 1 0zm3.1-2.4a.5.5 0 0 1 0 1h-1.4v.9h1.4a.5.5 0 0 1 0 1H15a.5.5 0 0 1-.5-.5V9a.5.5 0 0 1 .5-.5h1.9a.5.5 0 0 1 0 1h-1.4v.9z"
        />
    </Svg>
);

export const FacebookIcon = (p: P) => (
    <Svg {...p}>
        <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z" />
    </Svg>
);

export const MessengerIcon = (p: P) => (
    <Svg {...p}>
        <path d="M12 2C6.4 2 2 6.1 2 11.7c0 2.9 1.2 5.5 3.2 7.2.2.2.3.4.3.6l.1 1.8c0 .6.6 1 1.2.7l2-.9c.2-.1.4-.1.6 0 .9.3 1.9.4 2.9.4 5.6 0 10-4.1 10-9.7S17.6 2 12 2z" />
        <path
            fill="#fff"
            d="m6 14.5 2.9-4.7c.5-.7 1.5-.9 2.1-.4l2.3 1.8c.2.2.5.2.7 0l3.2-2.4c.4-.3 1 .2.7.6l-2.9 4.7c-.5.7-1.5.9-2.1.4l-2.3-1.8a.6.6 0 0 0-.7 0l-3.2 2.4c-.4.3-1-.2-.7-.6z"
        />
    </Svg>
);

export const InstagramIcon = (p: P) => (
    <Svg fill="none" stroke="currentColor" strokeWidth={2} {...p}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </Svg>
);

export const TiktokIcon = (p: P) => (
    <Svg {...p}>
        <path d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2-2.8V9a6.3 6.3 0 1 0 5.3 6.2V8.6a7.9 7.9 0 0 0 4.4 1.3V6.6a4.5 4.5 0 0 1-4.4-4.6z" />
    </Svg>
);

export const DiscordIcon = (p: P) => (
    <Svg {...p}>
        <path d="M19.5 5.3A17 17 0 0 0 15.3 4l-.5 1a15.7 15.7 0 0 0-5.6 0l-.5-1a17 17 0 0 0-4.2 1.3C1.8 9.4 1.1 13.4 1.4 17.3a17 17 0 0 0 5.2 2.6l1.1-1.7a11 11 0 0 1-1.7-.8l.4-.3a12.2 12.2 0 0 0 11.2 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a17 17 0 0 0 5.2-2.6c.4-4.5-.7-8.4-3.1-12zM8.7 14.9c-1 0-1.9-.9-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1zm6.6 0c-1 0-1.9-.9-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1z" />
    </Svg>
);

export const TelegramIcon = (p: P) => (
    <Svg {...p}>
        <path d="M21.5 4.1 2.9 11.3c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.6.7 1 .3l2.7-2.5 4.9 3.6c.9.5 1.5.2 1.7-.8l3.2-15c.3-1.3-.5-1.9-1.3-1.4zM8.3 13.9l10.1-6.4-8 7.4-.3 3.3z" />
    </Svg>
);

export const XIcon = (p: P) => (
    <Svg {...p}>
        <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" />
    </Svg>
);

export const YoutubeIcon = (p: P) => (
    <Svg {...p}>
        <path d="M22.5 7.2a2.8 2.8 0 0 0-2-2C18.8 4.7 12 4.7 12 4.7s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2C1 8.9 1 12 1 12s0 3.1.5 4.8a2.8 2.8 0 0 0 2 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2c.5-1.7.5-4.8.5-4.8s0-3.1-.5-4.8z" />
        <path fill="#fff" d="m9.8 15.2 5.7-3.2-5.7-3.2z" />
    </Svg>
);

export const BRAND_ICONS = {
    line: LineIcon,
    facebook: FacebookIcon,
    messenger: MessengerIcon,
    instagram: InstagramIcon,
    tiktok: TiktokIcon,
    discord: DiscordIcon,
    telegram: TelegramIcon,
    x: XIcon,
    youtube: YoutubeIcon,
} as const;

export const BRAND_COLORS: Record<string, string> = {
    line: "#06c755",
    facebook: "#1877f2",
    messenger: "#0084ff",
    instagram: "#e1306c",
    tiktok: "#111111",
    discord: "#5865f2",
    telegram: "#26a5e4",
    x: "#111111",
    youtube: "#ff0000",
    phone: "#16a34a",
    email: "#ea580c",
    website: "#2563eb",
    custom: "#7c3aed",
};
