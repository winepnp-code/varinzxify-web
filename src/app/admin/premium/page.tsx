import Link from "next/link";

import { AdminHeader } from "@/components/features/admin/ui";
import StockIntake from "@/components/features/admin/premium/stock-intake";
import TemplateEditor, { type Template } from "@/components/features/admin/premium/template-editor";
import UnitsList, { type SetRow } from "@/components/features/admin/premium/units-list";
import VariantSetup from "@/components/features/admin/premium/variant-setup";
import { Badge } from "@/components/ui/badge";
import { premiumApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { type TemplateField, UNIT_STATUS } from "@/lib/premium";
import { cn } from "@/lib/utils";

export const metadata = { title: "แอปพรีเมียม" };

const TABS = [
    { key: "stock", label: "เพิ่มสต๊อก" },
    { key: "units", label: "รายการสต๊อก" },
    { key: "setup", label: "ตั้งค่าแพ็กเกจ" },
    { key: "templates", label: "แม่แบบฟอร์ม" },
] as const;

type Search = Promise<Record<string, string | undefined>>;

/**
 * หลังบ้านแอปพรีเมียม → API /admin/premium/* (varinzxify-api/src/modules/premium/README.md)
 *   ?tab=stock|units|setup|templates  &variant=<แพ็กเกจ>  (+ ตัวกรอง status, receipt, expires_before ของแท็บรายการสต๊อก)
 */
export default async function AdminPremium({ searchParams }: { searchParams: Search }) {
    await requireStaff("inventory.manage");
    const q = await searchParams;
    const tab = TABS.some((t) => t.key === q.tab) ? q.tab! : "stock";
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

    // ข้อมูลตามแท็บ (ต้องเลือกแพ็กเกจก่อน ยกเว้นแท็บแม่แบบ)
    const setup = variant && tab !== "templates" ? await premiumApi.variantSetup(variant.id).catch(() => null) : null;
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
                title="แอปพรีเมียม (สต๊อกรายจอ)"
                subtitle="ลูกค้าซื้อทันทีด้วยยอดเงิน ไม่มีการจองสต๊อก · ค่าความลับเข้ารหัสก่อนบันทึก แสดงเฉพาะเจ้าของออเดอร์และแอดมิน"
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

            {tab === "templates" ? (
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
                                        {v.premium ? "★ " : ""}
                                        {v.product_name} · {v.name}
                                        {v.premium ? ` (พร้อมขาย ${v.available})` : ""}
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
                            เลือกแพ็กเกจก่อน (★ = ตั้งเป็นแอปพรีเมียมแล้ว)
                        </p>
                    ) : tab === "setup" && setup ? (
                        <VariantSetup
                            key={variant.id}
                            variantId={variant.id}
                            productId={variant.product_id}
                            productName={variant.product_name}
                            variantName={variant.name}
                            setup={setup.variant}
                            templates={setup.templates as Template[]}
                            rules={setup.rules}
                            selectedRules={setup.selected_rules}
                        />
                    ) : !fields ? (
                        <p className="rounded-xl bg-pastel-peach p-4 text-sm">
                            แพ็กเกจนี้ยังไม่ได้เลือกแม่แบบฟอร์ม →{" "}
                            <Link href={href({ tab: "setup" })} className="text-primary underline">
                                ตั้งค่าแพ็กเกจ
                            </Link>
                        </p>
                    ) : tab === "stock" ? (
                        <StockIntake key={variant.id} variantId={variant.id} fields={fields} />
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
                            <UnitsList sets={units.sets as unknown as SetRow[]} fields={fields} />
                        </>
                    ) : null}
                </>
            )}
        </>
    );
}
