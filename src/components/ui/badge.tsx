import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
    "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap",
    {
        variants: {
            tone: {
                pink: "bg-pastel-pink text-secondary-foreground",
                lavender: "bg-pastel-lavender text-accent-foreground",
                mint: "bg-pastel-mint text-success",
                peach: "bg-pastel-peach text-warning",
                neutral: "bg-muted text-muted-foreground",
            },
        },
        defaultVariants: { tone: "pink" },
    },
);

export function Badge({
    className,
    tone,
    ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
    return <span data-slot="badge" className={cn(badgeVariants({ tone }), className)} {...props} />;
}

// Skeleton ย้ายไปอยู่ที่ ui/skeleton.tsx แล้ว (ส่งต่อไว้ให้ไฟล์เก่าที่ import จากที่นี่ยังใช้ได้)
export { Skeleton } from "./skeleton";
