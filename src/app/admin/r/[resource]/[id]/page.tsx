import { notFound, redirect } from "next/navigation";

import BannerSizeGuide from "@/components/features/admin/banner-size-guide";
import ResourceForm from "@/components/features/admin/resource-form";
import { AdminHeader } from "@/components/features/admin/ui";
import { ApiError } from "@/lib/api/client";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

/** Resource metadata from the API: unknown resource → 404, no permission → back to the dashboard */
async function loadMeta(resource: string) {
    await requireStaff();
    try {
        return await adminApi.resourceMeta(resource);
    } catch (err) {
        if (err instanceof ApiError && err.status === 403) redirect("/admin?denied=1");
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }
}

export default async function ResourceEditPage({ params }: { params: Promise<{ resource: string; id: string }> }) {
    const { resource, id } = await params;
    const r = await loadMeta(resource);
    const row = id === "new" ? null : await adminApi.resource(resource, id).catch(() => null);
    if (id !== "new" && !row) notFound();
    return (
        <div className="max-w-2xl">
            <AdminHeader title={row ? `แก้ไข${r.label}` : `เพิ่ม${r.label}`} />
            {/* แบนเนอร์: บอกขนาดป้าย + ดาวน์โหลดแม่แบบ ก่อนกรอกฟอร์ม (components/features/admin/banner-size-guide.tsx) */}
            {resource === "banners" && (
                <div className="mb-4">
                    <BannerSizeGuide />
                </div>
            )}
            <ResourceForm
                resource={resource}
                fields={r.fields}
                initial={row}
                id={row ? String(row.id) : undefined}
                canDelete={Boolean(row)}
                softDelete={r.softDelete}
            />
        </div>
    );
}
