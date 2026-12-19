import {
    Activity,
    BadgePercent,
    Bell,
    BookOpen,
    Boxes,
    Briefcase,
    ChartBar,
    Clapperboard,
    Cloud,
    Coins,
    CreditCard,
    Crown,
    Eye,
    FileText,
    Film,
    Flame,
    Gamepad2,
    Gift,
    Globe,
    GraduationCap,
    Headphones,
    Heart,
    History,
    House,
    Image as ImageIcon,
    KeyRound,
    LayoutDashboard,
    LayoutGrid,
    Link as LinkIcon,
    type LucideIcon,
    Mail,
    Megaphone,
    MessageCircle,
    Music,
    Package,
    PackagePlus,
    Palette,
    Phone,
    Receipt,
    Rocket,
    Settings,
    Shield,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    Smartphone,
    Sparkles,
    Star,
    Store,
    Tag,
    Ticket,
    TicketPercent,
    Trophy,
    Tv,
    Type,
    Users,
    Wallet,
    Wrench,
    Zap,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import { APP_LOGO_COLORS, APP_LOGOS } from "./app-logos";
import { BRAND_COLORS, BRAND_ICONS } from "./brand-icons";

/**
 * ชุดไอคอนที่หลังบ้านเลือกได้ (หมวดหมู่ ช่องทางติดต่อ เมนู) — เก็บเป็นชื่อในฐานข้อมูล
 * แบรนด์ใช้ชื่อ brand:<ชื่อ> เช่น brand:line
 */
const LUCIDE: Record<string, LucideIcon> = {
    clapperboard: Clapperboard,
    film: Film,
    tv: Tv,
    music: Music,
    headphones: Headphones,
    "gamepad-2": Gamepad2,
    sparkles: Sparkles,
    palette: Palette,
    briefcase: Briefcase,
    "graduation-cap": GraduationCap,
    activity: Activity,
    "book-open": BookOpen,
    cloud: Cloud,
    smartphone: Smartphone,
    globe: Globe,
    "layout-grid": LayoutGrid,
    "layout-dashboard": LayoutDashboard,
    store: Store,
    "shopping-bag": ShoppingBag,
    "shopping-cart": ShoppingCart,
    package: Package,
    "package-plus": PackagePlus,
    boxes: Boxes,
    tag: Tag,
    "badge-percent": BadgePercent,
    ticket: Ticket,
    "ticket-percent": TicketPercent,
    gift: Gift,
    crown: Crown,
    star: Star,
    eye: Eye,
    trophy: Trophy,
    heart: Heart,
    flame: Flame,
    zap: Zap,
    rocket: Rocket,
    wallet: Wallet,
    coins: Coins,
    "credit-card": CreditCard,
    receipt: Receipt,
    users: Users,
    "message-circle": MessageCircle,
    phone: Phone,
    mail: Mail,
    link: LinkIcon,
    megaphone: Megaphone,
    bell: Bell,
    image: ImageIcon,
    "file-text": FileText,
    "chart-bar": ChartBar,
    history: History,
    shield: Shield,
    "shield-check": ShieldCheck,
    "key-round": KeyRound,
    settings: Settings,
    wrench: Wrench,
    house: House,
    type: Type, // ช่องทางขายฟอนต์ (lib/channels.ts)
};

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { strokeWidth?: number }>;

export const ICON_SET: Record<string, IconComponent> = {
    ...LUCIDE,
    ...Object.fromEntries(Object.entries(BRAND_ICONS).map(([k, v]) => [`brand:${k}`, v])),
    // โลโก้แอปสำหรับสินค้า (app-logos.tsx) เช่น brand:netflix
    ...Object.fromEntries(Object.entries(APP_LOGOS).map(([k, v]) => [`brand:${k}`, v])),
};
export const ICON_NAMES = Object.keys(ICON_SET);
/** ชื่อไอคอนเส้นทั่วไป (แท็บ "ไอคอน" ใน icon-picker) */
export const LINE_ICON_NAMES = Object.keys(LUCIDE);
/** ชื่อโลโก้แบรนด์/แอป (แท็บ "โลโก้แอป" ใน icon-picker) */
export const BRAND_ICON_NAMES = ICON_NAMES.filter((n) => n.startsWith("brand:"));

/** สีแบรนด์ของไอคอน brand:<ชื่อ> / null = ไอคอนทั่วไป (ใช้สีธีม) */
export function brandColor(name: string | null | undefined): string | null {
    if (!name?.startsWith("brand:")) return null;
    const key = name.slice(6);
    const hex = APP_LOGO_COLORS[key] ?? BRAND_COLORS[key] ?? null;
    // โลโก้สีดำ/เทาเข้ม (Apple, Notion, Steam…) → ใช้สีตัวอักษรของธีม ไม่งั้นมองไม่เห็นในโหมดมืด
    if (!hex) return null;
    const n = Number.parseInt(hex.slice(1), 16);
    const light = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    return light < 60 ? null : hex;
}

export function AppIcon({
    name,
    className,
    fallback = "layout-grid",
}: {
    name: string | null | undefined;
    className?: string;
    fallback?: string;
}) {
    const Icon = (name && ICON_SET[name]) || ICON_SET[fallback] || LayoutGrid;
    return <Icon className={className} aria-hidden="true" strokeWidth={1.75} />;
}
