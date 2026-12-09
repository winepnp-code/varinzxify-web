import { ChevronRight } from "lucide-react";
import Link from "next/link";

export default function SectionHeading({
    title,
    subtitle,
    href,
    cta = "ดูทั้งหมด",
}: {
    title: string;
    subtitle?: string;
    href?: string;
    cta?: string;
}) {
    return (
        <div className="mb-5 flex items-end justify-between gap-4">
            <div>
                <h2 className="text-2xl sm:text-[1.7rem]">{title}</h2>
                {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {href && (
                <Link
                    href={href}
                    className="flex shrink-0 items-center gap-0.5 rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                    {cta}
                    <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
            )}
        </div>
    );
}
