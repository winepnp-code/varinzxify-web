import type * as React from "react";

import { Search } from "lucide-react";

import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: React.ComponentProps<"input">) {
    return (
        <input
            type={type}
            data-slot="input"
            className={cn(
                "h-12 w-full min-w-0 rounded-md border border-input bg-card px-4 text-base outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50 aria-invalid:border-destructive md:text-[15px]",
                className,
            )}
            {...props}
        />
    );
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
    return (
        <textarea
            data-slot="textarea"
            className={cn(
                "min-h-28 w-full rounded-md border border-input bg-card px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 aria-invalid:border-destructive md:text-[15px]",
                className,
            )}
            {...props}
        />
    );
}

/**
 * ช่องค้นหามาตรฐานของทั้งเว็บ: ไอคอนแว่นขยายกึ่งกลางแนวตั้ง ระยะซ้ายขวาเท่ากัน ทรงแคปซูลเต็มความกว้าง
 * ใช้ในหน้าเติมเกม/บัตร/มือถือ (game-grid), หน้าสินค้า (product-filters), สติกเกอร์ LINE และคู่มือแอดมิน
 * label = ข้อความสำหรับ screen reader, ส่ง props อื่นต่อให้ <input> ตรง ๆ
 */
export function SearchInput({ label, className, ref, ...props }: React.ComponentProps<"input"> & { label: string }) {
    return (
        <label className={cn("relative block w-full min-w-0", className)}>
            <span className="sr-only">{label}</span>
            <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <Input ref={ref} type="search" className="rounded-full ps-12 pe-5" {...props} />
        </label>
    );
}
