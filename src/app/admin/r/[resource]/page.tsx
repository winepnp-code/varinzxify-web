import { notFound, redirect } from "next/navigation";

import { toggleResource } from "@/app/actions/admin";
import { StatusToggle } from "@/components/features/admin/status-toggle";
import {
    AdminHeader,
    DataTable,
    dt,
    ExportButton,
    flat,
    NewButton,
    Pager,
    SearchBar,
    type SP,
    StatusBadge,
    thb,
} from "@/components/features/admin/ui";
import { ApiError } from "@/lib/api/client";
import { adminApi } from "@/lib/api/endpoints";
import { staffData } from "@/lib/auth";
import type { ResourceField } from "@api/modules/admin";

function show(resource: string, f: ResourceField, row: Record<string, unknown>) {
    const v = row[f.name];
    if (f.type === "boolean" && f.toggle)
        return (
            <StatusToggle
                size="sm"
                checked={Boolean(v)}
                onLabel={f.toggle[0]}
                offLabel={f.toggle[1]}
                onToggle={toggleResource.bind(null, resource, String(row.id), f.name)}
            />
        );
    if (f.type === "boolean") return <StatusBadge value={Boolean(v)} />;
    if (f.type === "money") return thb(v as number | null);
    if (f.type === "datetime") return dt(v as string | null);
    if (f.type === "select") return f.options?.find((o) => o.value === v)?.label ?? String(v ?? "—");
    return String(v ?? "—");
}

/** Resource metadata from the API: unknown resource → 404, no permission → back to the dashboard */
async function loadMeta(resource: string) {
    try {
        return await staffData(undefined, adminApi.resourceMeta(resource));
    } catch (err) {
        if (err instanceof ApiError && err.status === 403) redirect("/admin?denied=1");
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }
}

export default async function ResourceListPage({
    params,
    searchParams,
}: {
    params: Promise<{ resource: string }>;
    searchParams: SP;
}) {
    const { resource } = await params;
    const sp = flat(await searchParams);
    const list = adminApi.resources(resource, sp);
    list.catch(() => undefined); // ไม่พบ/ไม่มีสิทธิ์ → loadMeta พาออกก่อน
    const r = await loadMeta(resource);
    const { items, meta } = await list;
    const cols = r.fields.filter((f) => f.list);
    return (
        <>
            <AdminHeader
                title={r.label}
                actions={
                    <>
                        <ExportButton href={`/admin/export/${resource}?q=${encodeURIComponent(sp.q ?? "")}`} />
                        <NewButton href={`/admin/r/${resource}/new`} />
                    </>
                }
            />
            <SearchBar q={sp.q} placeholder={`ค้นหา${r.label}`} />
            <DataTable
                rows={items}
                rowHref={(row) => `/admin/r/${resource}/${row.id}`}
                columns={cols.map((f) => ({
                    label: f.label,
                    cell: (row: Record<string, unknown>) => show(resource, f, row),
                }))}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
