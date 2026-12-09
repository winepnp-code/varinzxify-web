import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";

import { Loader } from "@/components/ui/loaders/loader";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
    "vz-action inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[color,background-color,transform,translate,scale,filter,outline-color] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
    {
        variants: {
            variant: {
                default: "bg-primary text-primary-foreground hover:bg-primary/90",
                soft: "bg-secondary text-secondary-foreground hover:bg-secondary/70",
                outline: "border border-input bg-card hover:bg-muted",
                ghost: "hover:bg-muted",
                dark: "bg-foreground text-background hover:bg-foreground/90",
            },
            size: {
                sm: "h-9 px-4 text-sm",
                md: "h-11 px-5 text-[15px]",
                lg: "h-13 px-7 text-base",
                icon: "size-11",
            },
        },
        defaultVariants: { variant: "default", size: "md" },
    },
);

export function Button({
    className,
    variant,
    size,
    asChild = false,
    loading = false,
    disabled,
    children,
    ...props
}: React.ComponentProps<"button"> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
        /** กำลังทำงาน: แสดงตัวโหลด (แบบที่แอดมินเลือก ถ้าใส่ในปุ่มได้) และกดซ้ำไม่ได้ */
        loading?: boolean;
    }) {
    const Comp = asChild ? Slot.Root : "button";
    // asChild (เช่น ห่อ <Link>) ต้องมีลูกตัวเดียว จึงไม่แทรกตัวโหลด
    if (asChild) {
        return (
            <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props}>
                {children}
            </Comp>
        );
    }
    return (
        <Comp
            data-slot="button"
            className={cn(buttonVariants({ variant, size, className }))}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...props}
        >
            {loading ? <Loader size="sm" tone="current" inline label="กำลังดำเนินการ" /> : null}
            {children}
        </Comp>
    );
}

export { buttonVariants };
