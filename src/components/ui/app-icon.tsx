import {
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
    Trophy,
    Tv,
    Type,
    Users,
    Wallet,
    Wrench,
    Zap,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import { BRAND_ICONS } from "./brand-icons";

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
    boxes: Boxes,
    tag: Tag,
    "badge-percent": BadgePercent,
    ticket: Ticket,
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
};
export const ICON_NAMES = Object.keys(ICON_SET);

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
