import Link from "next/link";

import { AdminHeader } from "@/components/features/admin/ui";
import PremiumTabs, { premiumTabs } from "@/components/features/admin/premium/premium-tabs";
import PremiumProviders, { type Provider } from "@/components/features/admin/premium/providers";
import PremiumReport, { type ReportData } from "@/components/features/admin/premium/report";
import RuleEditor, { type RuleSet } from "@/components/features/admin/premium/rule-editor";
import StockIntake from "@/components/features/admin/premium/stock-intake";
import StockDefaults from "@/components/features/admin/premium/stock-defaults";
import TemplateEditor, { type Template } from "@/components/features/admin/premium/template-editor";
import StockTable from "@/components/features/admin/premium/stock-table";
import PremiumWorklist, { type WorkData } from "@/components/features/admin/premium/worklist";
import { adminApi, premiumApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import type { TemplateField } from "@/lib/premium";
import { stockPackages, type StockTemplate } from "@/lib/stock-packages";

export const metadata = { title: "แอปพรีเมียม" };

type Search = Promise<Record<string, string | undefined>>;

/**
 * หลังบ้านแอปพรีเมียม → API /admin/premium/* (varinzxify-api/src/modules/premium/README.md)
 *   ตั้งแม่แบบ/กฎของตัวเลือกสินค้าที่หน้าสินค้า /admin/products/[id] (product-editor.tsx)
 *   ?tab=rules = คลังชุดกฎการใช้งาน (rule-editor.tsx) เลือกใช้ตอนลงสต๊อก · เห็นเฉพาะผู้มีสิทธิ์จัดการสินค้า
 *   ?tab=report&from=&to= (ระยะ 3: ต้นทุน/กำไรตามรอบรับเข้า) · ?tab=providers (ตัวเชื่อมผู้ให้บริการ)
 *   ?tab=work|stock|units|templates (work = งานค้าง: เคลมรอตรวจ · ส่งมีปัญหา · สต๊อกใกล้หมด · ชุดใกล้หมดอายุ)  &variant=<แพ็กเกจ>
 */
export default async function AdminPremium({ searchParams }: { searchParams: Search }) {
    const staff = await requireStaff("inventory.manage");
    const q = await searchParams;
    const tabs = premiumTabs(staff.permissions);
    const tab = tabs.some((t) => t.key === q.tab) ? q.tab! : "work";
    const [variants, templates] = await Promise.all([
        premiumApi.variants(),
        premiumApi.templates().catch(() => [] as Template[]),
    ]);
    const variant = variants.find((v) => v.id === q.variant) ?? null;

    // งานค้าง: ไม่ต้องเลือกแพ็กเกจ
    const work = tab === "work" ? ((await premiumApi.worklist()) as unknown as WorkData) : null;
    // ระยะ 3: รายงาน (ช่วงวันที่จาก URL) · ผู้ให้บริการ
    const report =
        tab === "report" ? ((await premiumApi.report({ from: q.from, to: q.to })) as unknown as ReportData) : null;
    const providers = tab === "providers" ? ((await premiumApi.providers()) as Provider[]) : null;
    // คลังชุดกฎ (รวมชุดที่ปิดอยู่ เพื่อเปิดกลับมาใช้ได้)
    const ruleSets =
        tab === "rules" ? (await adminApi.resources("rule_sets", { pageSize: 100 })).items as unknown as RuleSet[] : null;
    // ข้อมูลตามแท็บ (ต้องเลือกแพ็กเกจก่อน ยกเว้นแท็บแม่แบบ/งานค้าง)
    const setup =
        variant && !["templates", "rules", "work", "report", "providers"].includes(tab)
            ? await premiumApi.variantSetup(variant.id).catch(() => null)
            : null;
    const fields = ((setup?.templates ?? templates) as Template[]).find((t) => t.id === setup?.variant.form_template_id)
        ?.fields as TemplateField[] | undefined;

    return (
        <>
            <AdminHeader
                title="แอปพรีเมียม · สต๊อกรายจอ"
                subtitle="ลูกค้าซื้อทันทีด้วยยอดเงิน (หรือจ่ายตรง QR/บัตร) ไม่มีการจองสต๊อก · ค่าความลับเข้ารหัสก่อนบันทึก แสดงเฉพาะเจ้าของออเดอร์และแอดมิน"
            />
            <PremiumTabs active={tab} permissions={staff.permissions} variant={variant?.id} />

            {work ? (
                <PremiumWorklist data={work} />
            ) : report ? (
                <PremiumReport data={report} />
            ) : providers ? (
                <PremiumProviders providers={providers} />
            ) : ruleSets ? (
                <RuleEditor rules={ruleSets} />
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
                                        {v.premium ? ` · พรีเมียม (พร้อมขาย ${v.available} จอ)` : ""}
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
                    ) : (
                        <StockTable
                            key={variant.id}
                            variantId={variant.id}
                            name={variant.name}
                            fields={fields}
                            rules={setup?.rules.filter((r) => r.active) ?? []}
                            canManage={staff.permissions.has("products.manage")}
                        />
                    )}
                </>
            )}
        </>
    );
}
