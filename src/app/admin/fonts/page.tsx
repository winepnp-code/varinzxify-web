import Link from "next/link";
import { redirect } from "next/navigation";

import { toggleProduct } from "@/app/actions/admin";
import { FontDeleteButton } from "@/components/features/admin/font-delete-button";
import { FontSample } from "@/components/features/admin/font-manager";
import { FontStatusHelp } from "@/components/features/admin/font-status-help";
import { StatusToggle } from "@/components/features/admin/status-toggle";
import { AdminHeader, DataTable, flat, NewButton, Pager, SearchBar, type SP, thb } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { fontApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { AdminFontFilter, AdminFontMissing, AdminFontRow } from "@api/modules/fonts";

export const metadata = { title: "ฟอนต์ทั้งหมด" };

// ตัวกรองบนการ์ดสรุป ← API GET /admin/fonts summary
const FILTERS: { key: AdminFontFilter; label: string; tone: string }[] = [
    { key: "all", label: "ทั้งหมด", tone: "bg-card" },
    { key: "ready", label: "พร้อมขาย", tone: "bg-pastel-mint" },
    { key: "not_ready", label: "ยังไม่พร้อม", tone: "bg-pastel-peach" },
    { key: "bundle", label: "ชุดฟอนต์", tone: "bg-pastel-lavender" },
    { key: "draft", label: "ฉบับร่าง", tone: "bg-muted" },
];
// ขาดอะไรถึงยังขายไม่ได้ (API fonts/font.admin.ts list → missing)
const MISSING: Record<AdminFontMissing, string> = {
    file: "ไม่มีไฟล์ขาย",
    price: "ยังไม่ตั้งราคา",
    draft: "ยังไม่เปิดขาย",
    bundle_fonts: "ชุดยังไม่มีฟอนต์",
    preview: "ไม่มีไฟล์ตัวอย่าง",
};
// ของที่ยังขาดจนขายไม่ได้ (ไม่นับ "ยังไม่เปิดขาย" ที่ดูจากสวิตช์ และไฟล์ตัวอย่างที่แค่เตือน)
const blockers = (r: AdminFontRow) => r.missing.filter((m) => m !== "preview" && m !== "draft");
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/**
 * สต๊อกฟอนต์ /admin/fonts: ทุกฟอนต์ + ชุด พร้อมขายไหม ขาดอะไร · กดชื่อ = หน้าจัดการฟอนต์ /admin/fonts/[id]
 * API GET /admin/fonts (varinzxify-api/src/modules/fonts/font.admin.ts) · คู่มือ modules/fonts/README.md
 */
export default async function AdminFonts({ searchParams }: { searchParams: SP }) {
    await requireStaff("products.manage");
    const sp = flat(await searchParams);
    const filter = (FILTERS.find((f) => f.key === sp.filter)?.key ?? "all") as AdminFontFilter;
    const { items, summary, meta } = await fontApi.adminList({ q: sp.q, filter, page: sp.page });
    // ลบแถวสุดท้ายของหน้า → ย้อนมาหน้าที่มีข้อมูลโดยคงคำค้นและตัวกรองไว้
    if (meta.page > meta.totalPages) {
        const params = new URLSearchParams({ page: String(meta.totalPages) });
        if (sp.q) params.set("q", sp.q);
        if (filter !== "all") params.set("filter", filter);
        redirect(`/admin/fonts?${params}`);
    }
    const href = (key: AdminFontFilter) =>
        `?${new URLSearchParams(Object.entries({ q: sp.q, filter: key === "all" ? undefined : key }).filter(([, v]) => v) as [string, string][])}`;

    return (
        <>
            <AdminHeader
                title="ฟอนต์ทั้งหมด"
                subtitle="สต๊อกฟอนต์: เพิ่มฟอนต์ ตั้งราคาตามใบอนุญาต อัปไฟล์ขาย/ไฟล์ตัวอย่าง ในหน้าเดียว · ลูกค้าซื้อแล้วได้ไฟล์ฟอนต์ + ใบอนุญาต PDF"
                actions={<NewButton href="/admin/fonts/new" label="เพิ่มฟอนต์" />}
            />
            <nav aria-label="ตัวกรองฟอนต์" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {FILTERS.map((f) => (
                    <Link
                        key={f.key}
                        href={href(f.key)}
                        aria-current={filter === f.key ? "page" : undefined}
                        className={cn(
                            "rounded-2xl border p-3 transition hover:-translate-y-0.5 hover:shadow-md",
                            f.tone,
                            filter === f.key ? "border-primary ring-2 ring-primary/30" : "border-border",
                        )}
                    >
                        <span className="block text-2xl font-semibold">{summary[f.key].toLocaleString("th-TH")}</span>
                        <span className="text-sm text-muted-foreground">{f.label}</span>
                    </Link>
                ))}
            </nav>
            <SearchBar q={sp.q} placeholder="ชื่อฟอนต์ เครือ หรือ slug">
                {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
            </SearchBar>
            <DataTable<AdminFontRow>
                rows={items}
                rowHref={(r) => `/admin/fonts/${r.id}`}
                empty={sp.q || filter !== "all" ? "ไม่พบฟอนต์ตามเงื่อนไข" : "ยังไม่มีฟอนต์ — กด «เพิ่มฟอนต์» เพื่อเริ่ม"}
                columns={[
                    {
                        label: "ฟอนต์",
                        cell: (r) => (
                            <span className="flex flex-col gap-0.5">
                                <span>{r.name}</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    {r.family ?? "ไม่มีเครือ"}
                                    {r.is_bundle ? ` · ชุด ${r.bundle_count} ฟอนต์` : ""}
                                </span>
                            </span>
                        ),
                    },
                    { label: "ตัวอย่าง", cell: (r) => <FontSample path={r.preview_path} text={r.sample_text} /> },
                    {
                        label: "สถานะ",
                        cell: (r) => (
                            <span className="flex flex-col items-start gap-1.5 max-md:items-end">
                                {/* สวิตช์เปิด/ปิดขาย: เปิด = active, ปิด = ฉบับร่าง ← API PATCH /admin/products/:id/status (ระบบสินค้าเดิม) */}
                                {r.status === "archived" ? (
                                    <Badge tone="neutral">เก็บถาวร</Badge>
                                ) : (
                                    <StatusToggle
                                        size="sm"
                                        checked={r.status === "active" || r.status === "out_of_stock"}
                                        onToggle={toggleProduct.bind(null, r.id)}
                                        onLabel="เปิดขาย"
                                        offLabel="ปิดขาย"
                                    />
                                )}
                                <span className="flex flex-wrap gap-1 max-md:justify-end">
                                    {/* "ยังไม่เปิดขาย" ดูจากสวิตช์แล้ว ป้ายบอกแค่ของที่ยังขาด */}
                                    {blockers(r).length === 0 ? (
                                        <Badge tone={r.ready ? "mint" : "neutral"}>
                                            {r.ready ? "พร้อมขาย" : "ข้อมูลครบ เปิดขายได้"}
                                        </Badge>
                                    ) : (
                                        blockers(r).map((m) =>
                                            m === "bundle_fonts" || m === "file" ? (
                                                <FontStatusHelp key={m} id={r.id} label={MISSING[m]} missing={m} isBundle={r.is_bundle} />
                                            ) : (
                                                <Badge key={m} tone="peach">
                                                    {MISSING[m]}
                                                </Badge>
                                            ),
                                        )
                                    )}
                                    {r.missing.includes("preview") && <Badge tone="neutral">{MISSING.preview}</Badge>}
                                </span>
                            </span>
                        ),
                    },
                    {
                        label: "ไฟล์",
                        cell: (r) =>
                            r.is_bundle ? (
                                "ใช้ไฟล์ของฟอนต์ในชุด"
                            ) : (
                                <span className="flex flex-col gap-0.5">
                                    <span>{r.has_file ? `มีไฟล์${r.file_size ? ` · ${mb(r.file_size)}` : ""}` : "—"}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {["ปกติ", r.weights.thin && "บาง", r.weights.bold && "หนา"].filter(Boolean).join(" · ")}
                                    </span>
                                </span>
                            ),
                    },
                    {
                        label: "ราคา",
                        cell: (r) => (
                            <span className="flex flex-col gap-0.5">
                                <span>{r.from_price_satang ? `เริ่ม ${thb(r.from_price_satang)}` : "—"}</span>
                                <span className="text-xs text-muted-foreground">
                                    {r.priced_tiers}/{r.total_tiers} ใบอนุญาต
                                </span>
                            </span>
                        ),
                    },
                    { label: "ขายแล้ว", cell: (r) => r.sold_count.toLocaleString("th-TH") },
                    { label: "ใบที่ออก", cell: (r) => r.licenses_issued.toLocaleString("th-TH") },
                    { label: "จัดการ", cell: (r) => <FontDeleteButton id={r.id} name={r.name} /> },
                ]}
            />
            <Pager meta={meta} params={{ q: sp.q, filter: filter === "all" ? undefined : filter }} />
        </>
    );
}
