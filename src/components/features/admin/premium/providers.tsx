"use client";

import { Pencil, Plug, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deletePremiumProvider, savePremiumProvider } from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Modal, toast } from "@/components/ui/overlay";

/** ตัวเชื่อมผู้ให้บริการ ← API GET /admin/premium/providers (ไม่มีคีย์ลับ มีแค่ has_secret) */
export interface Provider {
    id: string;
    name: string;
    endpoint_url: string;
    has_secret: boolean;
    test_mode: boolean;
    active: boolean;
    last_ok_at: string | null;
    last_error: string | null;
}

type Draft = { id: string | null; name: string; endpoint_url: string; secret: string; test_mode: boolean; active: boolean };
const empty: Draft = { id: null, name: "", endpoint_url: "https://", secret: "", test_mode: true, active: true };

const fmt = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" }) + " น.";

/**
 * แท็บ «ผู้ให้บริการ» ของ /admin/premium → API /admin/premium/providers (premium/premium.provider.ts)
 *   ผูกกับแพ็กเกจที่หน้าสินค้า ("ส่งของจาก") · ขายแล้วระบบเรียก endpoint ขอโค้ด/ลิงก์ให้ลูกค้าเอง
 *   โหมดทดลอง = ไม่เรียกจริง สร้างโค้ด TEST-xxxx ไว้ลองขั้นตอนทั้งหมด
 */
export default function PremiumProviders({ providers }: { providers: Provider[] }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [edit, setEdit] = useState<Draft | null>(null);

    function save() {
        if (!edit) return;
        const { id, secret, ...rest } = edit;
        start(async () => {
            const res = await savePremiumProvider(id, { ...rest, ...(secret.trim() ? { secret } : {}) });
            if (!res.ok) return void toast.error(res.message);
            toast.success("บันทึกผู้ให้บริการแล้ว");
            setEdit(null);
            router.refresh();
        });
    }

    async function remove(p: Provider) {
        if (!(await confirm({ title: `ลบ ${p.name}?`, description: "ลบได้เมื่อไม่มีแพ็กเกจผูกอยู่", danger: true }))) return;
        start(async () => {
            const res = await deletePremiumProvider(p.id);
            toast.result(res, "ลบแล้ว");
            if (res.ok) router.refresh();
        });
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
                <p>
                    ระบบส่งคำขอ <code>POST</code> แบบ JSON{" "}
                    <code>{"{ request_id, order_no, product, variant, quantity, buyer_inputs }"}</code> พร้อมหัว{" "}
                    <code>X-Varinz-Signature</code> (HMAC-SHA256 ของเนื้อหาด้วยคีย์ลับ) · ลองใหม่ใช้ request_id เดิม
                </p>
                <p className="mt-1">
                    ผู้ให้บริการตอบ <code>{'{ "codes": ["..."] }'}</code> หรือ{" "}
                    <code>{'{ "items": [{ "fields": [{ "label", "value", "kind" }], "expires_at" }] }'}</code> · ค่าที่ได้เข้ารหัสก่อนเก็บ
                </p>
            </div>

            <Button className="w-fit" onClick={() => setEdit({ ...empty })}>
                <Plus aria-hidden="true" /> เพิ่มผู้ให้บริการ
            </Button>

            {providers.length === 0 ? (
                <p className="text-sm text-muted-foreground">ยังไม่มีผู้ให้บริการ</p>
            ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                    {providers.map((p) => (
                        <li key={p.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-card shadow-sm p-4 text-sm">
                            <div className="flex flex-wrap items-center gap-2">
                                <Plug aria-hidden="true" className="size-4 text-primary" />
                                <span className="font-medium">{p.name}</span>
                                {p.test_mode && <Badge tone="lavender">ทดลอง</Badge>}
                                {!p.active && <Badge tone="neutral">ปิดอยู่</Badge>}
                                {!p.has_secret && <Badge tone="peach">ไม่มีคีย์ลับ</Badge>}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">{p.endpoint_url}</p>
                            {p.last_ok_at && <p className="text-xs text-success">สำเร็จล่าสุด {fmt(p.last_ok_at)}</p>}
                            {p.last_error && <p className="text-xs text-destructive">ผิดพลาดล่าสุด: {p.last_error}</p>}
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    variant="soft"
                                    onClick={() =>
                                        setEdit({
                                            id: p.id,
                                            name: p.name,
                                            endpoint_url: p.endpoint_url,
                                            secret: "",
                                            test_mode: p.test_mode,
                                            active: p.active,
                                        })
                                    }
                                >
                                    <Pencil aria-hidden="true" /> แก้ไข
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive"
                                    disabled={pending}
                                    onClick={() => void remove(p)}
                                >
                                    <Trash2 aria-hidden="true" /> ลบ
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <Modal
                open={edit !== null}
                onOpenChange={(o) => !o && setEdit(null)}
                title={edit?.id ? "แก้ไขผู้ให้บริการ" : "เพิ่มผู้ให้บริการ"}
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setEdit(null)}>
                            ยกเลิก
                        </Button>
                        <Button loading={pending} onClick={save}>
                            บันทึก
                        </Button>
                    </>
                }
            >
                {edit && (
                    <div className="flex flex-col gap-3 text-sm">
                        <label className="flex flex-col gap-1">
                            ชื่อ
                            <Input value={edit.name} maxLength={80} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                        </label>
                        <label className="flex flex-col gap-1">
                            Endpoint (https เท่านั้น)
                            <Input
                                value={edit.endpoint_url}
                                maxLength={500}
                                onChange={(e) => setEdit({ ...edit, endpoint_url: e.target.value })}
                            />
                        </label>
                        <label className="flex flex-col gap-1">
                            คีย์ลับสำหรับเซ็นคำขอ
                            <Input
                                type="password"
                                autoComplete="new-password"
                                placeholder={edit.id ? "เว้นว่าง = ใช้คีย์เดิม" : ""}
                                value={edit.secret}
                                onChange={(e) => setEdit({ ...edit, secret: e.target.value })}
                            />
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                className="size-4 accent-primary"
                                checked={edit.test_mode}
                                onChange={(e) => setEdit({ ...edit, test_mode: e.target.checked })}
                            />
                            โหมดทดลอง (ไม่เรียกจริง ออกโค้ด TEST-xxxx)
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                className="size-4 accent-primary"
                                checked={edit.active}
                                onChange={(e) => setEdit({ ...edit, active: e.target.checked })}
                            />
                            เปิดใช้งาน
                        </label>
                    </div>
                )}
            </Modal>
        </div>
    );
}
