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

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
    return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}
