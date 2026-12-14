import { cn } from "@/lib/utils";

export function Avatar({ src, name, className }: { src: string | null; name: string; className?: string }) {
    return (
        <span
            className={cn(
                "grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary font-display text-primary-foreground",
                className,
            )}
        >
            {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- รูปจาก storage ขนาดเล็ก 256px อยู่แล้ว
                <img src={src} alt="" className="size-full object-cover" />
            ) : (
                <span aria-hidden="true">{(name.trim()[0] ?? "?").toUpperCase()}</span>
            )}
        </span>
    );
}
