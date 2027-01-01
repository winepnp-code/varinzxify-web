import { formatTHB } from "@/lib/validators/money";

export function Price({
    satang,
    original,
    className,
}: {
    satang: number | null;
    original?: number | null;
    className?: string;
}) {
    if (satang === null) return null;
    const onSale = original && original > satang;
    return (
        <span className={className}>
            <span className="font-semibold text-foreground">{formatTHB(satang)}</span>
            {onSale && (
                <>
                    <span className="ms-1.5 text-sm text-muted-foreground line-through">{formatTHB(original)}</span>
                    <span className="sr-only">ลดจาก {formatTHB(original)}</span>
                </>
            )}
        </span>
    );
}
