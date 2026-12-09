import { Loader } from "@/components/ui/loaders/loader";
import { Skeleton, SkeletonCard, SkeletonTable, SkeletonText } from "@/components/ui/skeleton";

/**
 * หน้ารอโหลดสำเร็จรูป ใช้ใน loading.tsx ของแต่ละกลุ่มหน้า (Next แสดงทันทีตอนกดเปลี่ยนหน้า)
 * ตัวโหลดตรงกลางใช้แบบที่แอดมินเลือกใน /admin/settings/ui
 *
 *   page    = หน้าทั่วไป (หัวข้อ + ตัวโหลด + ข้อความ)     → app/(main)/loading.tsx
 *   grid    = รายการสินค้า                             → app/(main)/products/loading.tsx
 *   detail  = หน้ารายละเอียดสินค้า                      → app/(main)/products/[slug]/loading.tsx
 *   list    = รายการในบัญชีลูกค้า                       → app/(main)/account/loading.tsx
 *   table   = ตารางหลังบ้าน                            → app/admin/loading.tsx
 *   center  = ตัวโหลดกลางจออย่างเดียว                   → app/(auth)/loading.tsx
 */
export function PageLoading({
    variant = "page",
    label = "กำลังโหลด",
}: {
    variant?: "page" | "grid" | "detail" | "list" | "table" | "center";
    label?: string;
}) {
    const wrap = variant === "list" || variant === "table" ? "" : "container-page pt-8 pb-10";

    return (
        <div className={wrap} aria-busy="true">
            {variant === "center" ? (
                <div className="grid min-h-[50dvh] place-items-center">
                    <Loader size="lg" label={label} />
                </div>
            ) : null}

            {variant === "page" ? (
                <>
                    <Skeleton className="h-9 w-56 rounded-full" />
                    <div className="grid min-h-48 place-items-center py-10">
                        <Loader size="lg" label={label} />
                    </div>
                    <SkeletonText lines={4} className="max-w-2xl" />
                </>
            ) : null}

            {variant === "grid" ? (
                <>
                    <Skeleton className="h-10 w-48 rounded-full" />
                    <Skeleton className="mt-6 h-12 w-full rounded-full" />
                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {Array.from({ length: 8 }, (_, i) => (
                            <SkeletonCard key={i} />
                        ))}
                    </div>
                    <span className="sr-only">
                        <Loader label={label} />
                    </span>
                </>
            ) : null}

            {variant === "detail" ? (
                <div className="grid gap-8 md:grid-cols-2">
                    <Skeleton className="aspect-square w-full rounded-xl" />
                    <div className="flex flex-col gap-4">
                        <Skeleton className="h-9 w-4/5 rounded-full" />
                        <Skeleton className="h-6 w-32 rounded-full" />
                        <SkeletonText lines={4} />
                        <div className="mt-2 grid grid-cols-2 gap-3">
                            {Array.from({ length: 4 }, (_, i) => (
                                <Skeleton key={i} className="h-16 rounded-lg" />
                            ))}
                        </div>
                        <Skeleton className="h-12 w-full rounded-full" />
                        <span className="sr-only">
                            <Loader label={label} />
                        </span>
                    </div>
                </div>
            ) : null}

            {variant === "list" ? (
                <div className="flex flex-col gap-3">
                    <Skeleton className="h-8 w-48 rounded-full" />
                    {Array.from({ length: 4 }, (_, i) => (
                        <div key={i} className="flex items-center gap-4 rounded-xl border bg-card p-4">
                            <Skeleton className="size-12 shrink-0 rounded-lg" />
                            <SkeletonText lines={2} className="flex-1" />
                        </div>
                    ))}
                    <span className="sr-only">
                        <Loader label={label} />
                    </span>
                </div>
            ) : null}

            {variant === "table" ? (
                <div className="flex flex-col gap-5">
                    <div className="flex items-center justify-between gap-4">
                        <Skeleton className="h-8 w-56 rounded-full" />
                        <Loader size="sm" inline label={label} />
                    </div>
                    <Skeleton className="h-11 w-full max-w-md rounded-full" />
                    <SkeletonTable />
                </div>
            ) : null}
        </div>
    );
}
