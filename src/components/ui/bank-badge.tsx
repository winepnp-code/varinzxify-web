import { BANKS, type BankCode } from "@/lib/banks";
import { cn } from "@/lib/utils";

/** ไอคอนธนาคารแบบวงกลม (สีประจำธนาคาร + ตัวย่อ) — ใช้ในหน้าชำระเงินและหลังบ้าน (ข้อมูลใน lib/banks.ts) */
export function BankBadge({ bank, className }: { bank: BankCode; className?: string }) {
    const m = BANKS[bank] ?? BANKS.other;
    return (
        <span
            aria-hidden="true"
            className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full font-semibold leading-none",
                m.mark.length > 3 ? "text-[10px]" : m.mark.length > 2 ? "text-xs" : "text-sm",
                className,
            )}
            style={{ background: m.color, color: m.ink }}
        >
            {m.mark}
        </span>
    );
}
