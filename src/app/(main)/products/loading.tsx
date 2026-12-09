import { Skeleton } from "@/components/ui/badge";

export default function Loading() {
    return (
        <div className="container-page pb-10 pt-8" aria-busy="true" aria-label="กำลังโหลดสินค้า">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="mt-6 h-12 w-full rounded-full" />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }, (_, i) => (
                    <Skeleton key={i} className="aspect-[4/5] rounded-xl" />
                ))}
            </div>
        </div>
    );
}
