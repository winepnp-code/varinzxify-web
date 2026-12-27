import { ChevronDown, House } from "lucide-react";
import Link from "next/link";

import { AppIcon } from "@/components/ui/app-icon";
import { Popover, PopoverClose } from "@/components/ui/overlay";
import { openChannels, robuxLink } from "@/lib/channels";
import { getCategories, type getSettings } from "@/lib/data";
import { isOn, routeOff } from "@/lib/features";

type Settings = Awaited<ReturnType<typeof getSettings>>;
type Item = { href: string; label: string };

const pill = "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-4 py-1.5 text-[15px] font-medium transition-colors";
const plain = `${pill} text-foreground/80 hover:bg-primary/10 hover:text-foreground`;

/** รายการในเมนูย่อย (กดแล้วปิด Popover) */
function Items({ items }: { items: Item[] }) {
    return items.map(({ href, label }) => (
        <PopoverClose asChild key={href}>
            <Link href={href} prefetch={false} className="rounded-lg px-3 py-2 text-sm hover:bg-muted">{label}</Link>
        </PopoverClose>
    ));
}

/** ปุ่มเมนูหมวดที่มีลูกศรเปิดเมนูย่อย → Popover ของชุด UI (components/ui/overlay/popover.tsx) */
function Menu({ label, items }: { label: string; items: Item[] }) {
    return (
        <Popover
            label={label}
            align="start"
            className="grid max-h-[70vh] w-60 gap-0.5 overflow-y-auto p-2"
            trigger={<button type="button" className={plain}>{label}<ChevronDown className="size-4" aria-hidden="true" /></button>}
        >
            <Items items={items} />
        </Popover>
    );
}

/**
 * แถวเมนูหมวดใต้หัวเว็บ (เฉพาะจอคอม · หน้าแรกแบบร้านแน่น) ← site-header.tsx
 * ช่องทางขายจาก openChannels() (lib/channels.ts) · หมวดย่อยจาก api /categories (getCategories ใน lib/data.ts)
 */
export async function MarketNav({ settings }: { settings: Settings }) {
    const { features } = settings;
    const robux = robuxLink(settings);
    const categories = await getCategories().catch(() => []);
    const channels = openChannels(settings).map((channel) => {
        // แคตตาล็อกที่กรองด้วย products.kind ได้ → มีเมนูย่อย (หมวด + ขายดี + มาใหม่)
        const kind = channel.key === "shop" ? "app" : channel.kind;
        if (kind !== "app" && kind !== "game" && kind !== "font") return { ...channel, items: null };
        const base = `/products?kind=${kind}`;
        const label = channel.key === "shop" ? "แอปพรีเมียม" : channel.label;
        return {
            ...channel,
            label,
            items: [
                { href: channel.key === "shop" ? base : channel.href, label: `${label}ทั้งหมด` },
                ...categories.filter((c) => c.kind === kind).map((c) => ({ href: `/products?category=${c.slug}`, label: c.name })),
                { href: `${base}&sort=popular`, label: "ขายดี" },
                { href: `${base}&sort=newest`, label: "มาใหม่" },
            ],
        };
    });
    const more: Item[] = [
        { href: "/categories", label: "ทุกหมวดหมู่" },
        { href: "/products", label: "สินค้าทั้งหมด" },
        { href: "/promotions", label: "โปรโมชัน" },
        { href: "/membership", label: "สมาชิกพรีเมียม" },
        { href: "/rewards", label: "สะสมดาว" },
        { href: "/orders", label: "ตรวจสอบคำสั่งซื้อ" },
        { href: "/faq", label: "คำถามที่พบบ่อย" },
        { href: "/support", label: "แจ้งปัญหา / เคลม" },
        { href: "/contact", label: "ช่วยเหลือ / ติดต่อเรา" },
    ].filter(({ href }) => !routeOff(features, href) && (href !== "/promotions" || isOn(features, "promotions")));
    return (
        <nav aria-label="เมนูหมวด" className="hidden border-t border-primary/10 lg:block">
            <div className="container-page flex items-center justify-between gap-1 overflow-x-auto py-1.5">
                <Link href="/" className={`${pill} bg-primary text-primary-foreground shadow-sm hover:bg-primary/90`}>
                    <House className="size-4" fill="currentColor" aria-hidden="true" />หน้าหลัก
                </Link>
                {robux && (
                    <Link href={robux.href} className={`${pill} bg-primary/15 text-primary hover:bg-primary/25`}>
                        <AppIcon name={robux.icon} className="size-4" />{robux.label}
                    </Link>
                )}
                {channels.map(({ key, href, label, items }) => items
                    ? <Menu key={key} label={label} items={items} />
                    : <Link key={key} href={href} prefetch={false} className={plain}>{label}</Link>)}
                <Menu label="บริการอื่นๆ" items={more} />
            </div>
        </nav>
    );
}
