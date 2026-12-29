"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { deleteTaxProfile, saveTaxProfile } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { type TaxProfileInput, taxProfileInput } from "@/lib/validators/forms";

import { profileValues, TaxBuyerFields, type TaxProfile } from "./tax-buyer-fields";

/**
 * ข้อมูลใบกำกับภาษีของลูกค้า (หน้าข้อมูลส่วนตัว app/(main)/account/page.tsx): เพิ่ม · แก้ · ลบ ได้สูงสุด 10 ชุด
 * ชุดที่แก้ล่าสุดถูกเติมในฟอร์มขอใบกำกับให้เอง (tax-request-form.tsx) · แก้ตรงนี้ไม่เปลี่ยนใบที่ออกไปแล้ว
 */
export function TaxProfiles({ items, defaultEmail }: { items: TaxProfile[]; defaultEmail: string }) {
    const router = useRouter();
    const [editing, setEditing] = useState<TaxProfile | "new" | null>(null);

    async function remove(p: TaxProfile) {
        if (!(await confirm({ title: `ลบข้อมูลภาษี "${p.buyer_name}"?`, danger: true }))) return;
        const r = await deleteTaxProfile(p.id);
        toast.result(r, "ลบข้อมูลภาษีแล้ว");
        if (r.ok) router.refresh();
    }

    return (
        <section
            id="tax-profiles"
            aria-labelledby="tax-profiles-title"
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="tax-profiles-title" className="text-lg">
                    ข้อมูลใบกำกับภาษี
                </h2>
                {items.length < 10 && (
                    <Button size="sm" variant="soft" onClick={() => setEditing("new")}>
                        เพิ่มข้อมูล
                    </Button>
                )}
            </div>
            <p className="text-sm text-muted-foreground">
                บันทึกไว้เพื่อเติมในฟอร์มขอใบกำกับภาษีให้เอง · แก้ตรงนี้ไม่เปลี่ยนใบที่ออกไปแล้ว
            </p>
            {items.length > 0 && (
                <ul className="divide-y divide-border">
                    {items.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-start gap-3 py-3">
                            <div className="min-w-0 flex-1 text-sm">
                                <p className="font-medium">{p.buyer_name}</p>
                                <p className="text-muted-foreground">
                                    {p.buyer_type === "company" ? "นิติบุคคล" : "บุคคลธรรมดา"}
                                    {p.buyer_tax_id && ` · ${p.buyer_tax_id}`}
                                    {p.buyer_type === "company" &&
                                        ` · ${p.branch_type === "branch" ? `สาขาที่ ${p.branch_no}` : "สำนักงานใหญ่"}`}
                                </p>
                                <p className="whitespace-pre-line text-muted-foreground">{p.buyer_address}</p>
                            </div>
                            <div className="flex gap-2">
                                <Button size="sm" variant="soft" onClick={() => setEditing(p)}>
                                    แก้ไข
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => remove(p)}>
                                    ลบ
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            <Modal
                open={!!editing}
                onOpenChange={(o) => !o && setEditing(null)}
                title={editing === "new" ? "เพิ่มข้อมูลใบกำกับภาษี" : "แก้ไขข้อมูลใบกำกับภาษี"}
                size="lg"
            >
                {editing && (
                    <ProfileEditor
                        profile={editing === "new" ? null : editing}
                        defaultEmail={defaultEmail}
                        onDone={() => setEditing(null)}
                    />
                )}
            </Modal>
        </section>
    );
}

function ProfileEditor({
    profile,
    defaultEmail,
    onDone,
}: {
    profile: TaxProfile | null;
    defaultEmail: string;
    onDone: () => void;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const form = useForm<TaxProfileInput>({
        resolver: zodResolver(taxProfileInput),
        defaultValues: profile
            ? profileValues(profile)
            : { buyer_type: "person", branch_type: "head", email: defaultEmail },
    });
    const save = form.handleSubmit((values) =>
        start(async () => {
            const r = await saveTaxProfile(values, profile?.id);
            toast.result(r, "บันทึกข้อมูลใบกำกับภาษีแล้ว");
            if (!r.ok) return;
            onDone();
            router.refresh();
        }),
    );
    return (
        <form onSubmit={save} className="space-y-5" noValidate>
            <TaxBuyerFields form={form} />
            <Button type="submit" loading={pending}>
                บันทึก
            </Button>
        </form>
    );
}
