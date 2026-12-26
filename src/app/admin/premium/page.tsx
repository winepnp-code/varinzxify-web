import Link from "next/link";

import { AdminHeader } from "@/components/features/admin/ui";
import PremiumProviders, { type Provider } from "@/components/features/admin/premium/providers";
import PremiumReport, { type ReportData } from "@/components/features/admin/premium/report";
import StockIntake from "@/components/features/admin/premium/stock-intake";
import StockDefaults from "@/components/features/admin/premium/stock-defaults";
import TemplateEditor, { type Template } from "@/components/features/admin/premium/template-editor";
import UnitsList, { type SetRow } from "@/components/features/admin/premium/units-list";
import PremiumWorklist, { type WorkData } from "@/components/features/admin/premium/worklist";
import { Badge } from "@/components/ui/badge";
import { premiumApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { type TemplateField, UNIT_STATUS } from "@/lib/premium";
import { stockPackages, type StockTemplate } from "@/lib/stock-packages";
import { cn } from "@/lib/utils";

export const metadata = { title: "แอปพรีเมียม" };

const TABS = [
    { key: "work", label: "งานค้าง" },
    { key: "stock", label: "เพิ่มสต๊อก" },
    { key: "units", label: "รายการสต๊อก" },
    { key: "templates", label: "แม่แบบฟอร์ม" },
    { key: "report", label: "รายงาน" },
    { key: "providers", label: "ผู้ให้บริการ" },
] as const;

type Search = Promise<Record<string, string | undefined>>;

/**
 * หลังบ้านแอปพรีเมียม → API /admin/premium/* (varinzxify-api/src/modules/premium/README.md)
 *   ตั้งแม่แบบ/กฎของตัวเลือกสินค้าที่หน้าสินค้า /admin/products/[id] (product-editor.tsx)
 *   ?tab=report&from=&to= (ระยะ 3: ต้นทุน/กำไรตามรอบรับเข้า) · ?tab=providers (ตัวเชื่อมผู้ให้บริการ)
 *   ?tab=work|stock|units|templates (work = งานค้าง: เคลมรอตรวจ · ส่งมีปัญหา · สต๊อกใกล้หมด · ชุดใกล้หมดอายุ)  &variant=<แพ็กเกจ>  (+ ตัวกรอง status, receipt, expires_before ของแท็บรายการสต๊อก)
 */
export default async function AdminPremium({ searchParams }: { searchParams: Search }) {
    const staff = await requireStaff("inventory.manage");
    const q = await searchParams;
    const tab = TABS.some((t) => t.key === q.tab) ? q.tab! : "work";
    const [variants, templates] = await Promise.all([
        premiumApi.variants(),
        premiumApi.templates().catch(() => [] as Template[]),
    ]);
    const variant = variants.find((v) => v.id === q.variant) ?? null;
    const href = (p: Record<string, string | undefined>) => {
        const s = new URLSearchParams();
        for (const [k, v] of Object.entries({ tab, variant: variant?.id, ...p })) if (v) s.set(k, v);
        return `/admin/premium?${s}`;
    };

    // งานค้าง: ไม่ต้องเลือกแพ็กเกจ
    const work = tab === "work" ? ((await premiumApi.worklist()) as unknown as WorkData) : null;
    // ระยะ 3: รายงาน (ช่วงวันที่จาก URL) · ผู้ให้บริการ
    const report =
        tab === "report" ? ((await premiumApi.report({ from: q.from, to: q.to })) as unknown as ReportData) : null;
    const providers = tab === "providers" ? ((await premiumApi.providers()) as Provider[]) : null;
    // ข้อมูลตามแท็บ (ต้องเลือกแพ็กเกจก่อน ยกเว้นแท็บแม่แบบ/งานค้าง)
    const setup =
        variant && !["templates", "work", "report", "providers"].includes(tab)
            ? await premiumApi.variantSetup(variant.id).catch(() => null)
            : null;
    const fields = ((setup?.templates ?? templates) as Template[]).find((t) => t.id === setup?.variant.form_template_id)
        ?.fields as TemplateField[] | undefined;
    const units =
        variant && tab === "units"
            ? await premiumApi.units({
                  variant: variant.id,
                  status: q.status,
                  receipt: q.receipt,
                  expires_before: q.expires_before,
              })
            : null;

    return (
        <>
            <AdminHeader
                title="สต๊อกแอปพรีเมียม (รายจอ)"
                subtitle="ลูกค้าซื้อทันทีด้วยยอดเงิน (หรือจ่ายตรง QR/บัตร) ไม่มีการจองสต๊อก · ค่าความลับเข้ารหัสก่อนบันทึก แสดงเฉพาะเจ้าของออเดอร์และแอดมิน"
                actions={
                    <Link href="/admin/r/rule_sets" className="text-sm text-primary hover:underline">
                        คลังกฎและวิธีใช้งาน →
                    </Link>
                }
            />
            <nav aria-label="แท็บ" className="mb-4 flex flex-wrap gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t.key}
                        href={href({ tab: t.key, status: undefined, receipt: undefined })}
                        aria-current={tab === t.key ? "page" : undefined}
                        className={cn(
                            "rounded-full px-4 py-1.5 text-sm",
                            tab === t.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                        )}
                    >
                        {t.label}
                    </Link>
                ))}
            </nav>

            {work ? (
                <PremiumWorklist data={work} />
            ) : report ? (
                <PremiumReport data={report} />
            ) : providers ? (
                <PremiumProviders providers={providers} />
            ) : tab === "templates" ? (
                <TemplateEditor templates={templates as Template[]} />
            ) : (
                <>
                    {/* เลือกแพ็กเกจ (GET form → URL แชร์ได้) */}
                    <form className="mb-4 flex flex-wrap items-end gap-2">
                        <input type="hidden" name="tab" value={tab} />
                        <label className="flex min-w-72 flex-1 flex-col gap-1 text-sm">
                            แพ็กเกจ
                            <select
                                name="variant"
                                defaultValue={variant?.id ?? ""}
                                className="h-11 rounded-xl border border-input bg-card px-3"
                            >
                                <option value="">— เลือกแพ็กเกจ —</option>
                                {variants.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.product_name} · {v.name}
                                        {v.premium ? ` · พรีเมียม (ว่าง ${v.available} จอ)` : ""}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button type="submit" className="h-11 rounded-full bg-secondary px-5 text-sm">
                            เลือก
                        </button>
                    </form>
                    {!variant ? (
                        <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                            เลือกแพ็กเกจก่อน (ที่ต่อท้ายว่า “พรีเมียม” = ตั้งเป็นแอปพรีเมียมแล้ว)
                        </p>
                    ) : tab === "stock" && setup ? (
                        <>
                            <StockDefaults key={`${variant.id}:${setup.variant.form_template_id}:${setup.variant.rule_set_ids.join(",")}`} setup={setup} canEdit={staff.permissions.has("products.manage")} />
                            {fields && (
                                <StockIntake
                                    key={`${variant.id}:${setup.variant.form_template_id}`}
                                    packages={stockPackages(variants, setup.templates as StockTemplate[], variant.product_id)}
                                    variantId={variant.id}
                                    productId={variant.product_id}
                                    templates={setup.templates as StockTemplate[]}
                                    rules={setup.rules.filter((r) => r.active)}
                                    canManage={staff.permissions.has("products.manage")}
                                />
                            )}
                        </>
                    ) : !fields ? (
                        <p className="rounded-xl bg-pastel-peach p-4 text-sm">
                            ตัวเลือกนี้ยังไม่ได้ตั้งวิธีส่งเป็น "สต๊อกรายจอ" →{" "}
                            <Link href={`/admin/products/${variant.product_id}`} className="text-primary underline">
                                ตั้งที่หน้าสินค้า
                            </Link>
                        </p>
                    ) : units ? (
                        <>
                            <div className="mb-3 flex flex-wrap gap-2 text-sm">
                                <Link href={href({ status: undefined })}>
                                    <Badge tone={!q.status ? "pink" : "neutral"}>ทั้งหมด</Badge>
                                </Link>
                                {Object.entries(UNIT_STATUS).map(([k, v]) => (
                                    <Link key={k} href={href({ status: k })}>
                                        <Badge tone={q.status === k ? "pink" : v.tone}>
                                            {v.label} {units.counts[k] ?? 0}
                                        </Badge>
                                    </Link>
                                ))}
                            </div>
                            <form className="mb-3 flex flex-wrap items-end gap-2 text-sm">
                                <input type="hidden" name="tab" value="units" />
                                <input type="hidden" name="variant" value={variant.id} />
                                {q.status && <input type="hidden" name="status" value={q.status} />}
                                <label className="flex flex-col gap-1">
                                    หมดอายุก่อนวันที่
                                    <input
                                        type="date"
                                        name="expires_before"
                                        defaultValue={q.expires_before}
                                        className="h-9 rounded-xl border border-input bg-card px-3"
                                    />
                                </label>
                                <button type="submit" className="h-9 rounded-full bg-secondary px-4">
                                    กรอง
                                </button>
                            </form>
                            <UnitsList
                                sets={units.sets as unknown as SetRow[]}
                                fields={fields}
                                rules={setup?.rules.filter((r) => r.active) ?? []}
                                canManage={staff.permissions.has("products.manage")}
                            />
                        </>
                    ) : null}
                </>
            )}
        </>
    );
}
