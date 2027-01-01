import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

/** บัตรสะสมดาว — ตัวอย่างหน้าตา; จำนวนช่องและเงื่อนไขจริงตั้งจากหลังบ้าน (star_rules.card_slots) */
export default function StarCardView({
    storeName,
    customerCode,
    filled,
    slots,
    toNext,
    total,
    sample = false,
}: {
    storeName: string;
    customerCode: string;
    filled: number;
    slots: number;
    toNext: number | null;
    /** ดาวทั้งหมดที่มี (บัตรแสดงแค่ใบปัจจุบัน ถ้ามีเกินจำนวนช่องจะเห็นไม่ครบ) */
    total?: number;
    sample?: boolean;
}) {
    return (
        <figure className="relative mx-auto w-full max-w-md overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-pastel-pink via-card to-pastel-lavender p-6 shadow-[0_10px_40px_rgb(184_62_120/0.12)] ring-1 ring-border">
            <div className="flex items-start justify-between">
                <div>
                    <p className="font-display text-lg font-semibold">{storeName}</p>
                    <p className="text-xs tracking-[0.2em] text-muted-foreground">STAR REWARDS CARD</p>
                </div>
                <span className="rounded-full bg-card/80 px-3 py-1 text-xs font-medium">
                    {total === undefined ? `${filled} / ${slots}` : `มี ${total.toLocaleString("th-TH")} ดาว`}
                </span>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Customer ID: {customerCode}</p>
            <ol className="mt-4 grid grid-cols-5 gap-2.5" aria-label={`ดาวสะสม ${filled} จาก ${slots} ช่อง`}>
                {Array.from({ length: slots }, (_, i) => (
                    <li
                        key={i}
                        className={cn(
                            "grid aspect-square place-items-center rounded-full",
                            i < filled
                                ? "bg-primary text-primary-foreground"
                                : "bg-card text-border ring-1 ring-border",
                        )}
                    >
                        <Star className={cn("size-5", i < filled && "fill-current")} aria-hidden="true" />
                    </li>
                ))}
            </ol>
            {toNext !== null && (
                <figcaption className="mt-4 text-center text-sm">
                    {toNext > 0 ? (
                        <>
                            สะสมอีก <b className="text-primary">{toNext} ดาว</b> เพื่อเริ่มใช้เป็นส่วนลด
                        </>
                    ) : (
                        "ใช้เป็นส่วนลดตอนชำระเงินได้เลย"
                    )}
                </figcaption>
            )}
            {sample && <p className="mt-2 text-center text-[11px] text-muted-foreground">ตัวอย่างบัตร</p>}
        </figure>
    );
}
