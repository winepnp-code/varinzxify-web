import { Pause, Wrench } from "lucide-react";

import { AppIcon } from "@/components/ui/app-icon";
import { BRAND_COLORS } from "@/components/ui/brand-icons";
import { Tip } from "@/components/ui/overlay";
import { CONTACT_META, type ContactChannel, channelHref } from "@/lib/contact";

/** โหมดปิดปรับปรุงร้าน: ลูกค้าเห็นหน้านี้แทนทุกหน้า ทีมงานที่เข้าระบบยังใช้เว็บได้ตามปกติ */
export function MaintenanceScreen({
    storeName,
    message,
    channels,
}: {
    storeName: string;
    message: string;
    channels: ContactChannel[];
}) {
    return (
        <main id="main" className="grid min-h-dvh vz-page-tint place-items-center bg-pastel-lavender/40 p-6">
            <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border bg-card p-8 text-center shadow-lg">
                <span className="grid size-16 place-items-center rounded-full bg-pastel-peach text-warning">
                    <Wrench className="size-8" aria-hidden="true" />
                </span>
                <p className="font-display text-lg text-primary">{storeName}</p>
                <h1 className="text-2xl">ปิดปรับปรุงชั่วคราว</h1>
                <p className="whitespace-pre-line text-muted-foreground">{message}</p>
                {channels.length > 0 && (
                    <ul className="flex flex-wrap justify-center gap-2" aria-label="ช่องทางติดต่อ">
                        {channels.map((c, i) => (
                            <li key={i}>
                                <Tip content={c.label}>
                                    <a
                                        href={channelHref(c)}
                                        target={c.type === "phone" || c.type === "email" ? undefined : "_blank"}
                                        rel="noopener noreferrer"
                                        aria-label={c.label}
                                        className="grid size-11 place-items-center rounded-full text-white"
                                        style={{ background: BRAND_COLORS[c.type] }}
                                    >
                                        <AppIcon name={c.icon || CONTACT_META[c.type].icon} className="size-5" />
                                    </a>
                                </Tip>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </main>
    );
}

/** งดรับออเดอร์ชั่วคราว: แถบแจ้งใต้ header (ดูสินค้าได้ปกติ) */
export function OrdersPausedBar({ message }: { message: string }) {
    return (
        <p
            role="status"
            className="flex items-center justify-center gap-2 bg-warning/15 px-4 py-2 text-center text-sm font-medium text-warning"
        >
            <Pause className="size-4 shrink-0" aria-hidden="true" /> {message || "งดรับออเดอร์ชั่วคราว"}
        </p>
    );
}
