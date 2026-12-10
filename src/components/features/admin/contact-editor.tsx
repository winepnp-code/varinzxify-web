"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { AppIcon } from "@/components/ui/app-icon";
import { BRAND_COLORS } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { Input } from "@/components/ui/input";
import { CONTACT_META, type ContactChannel, contactChannels, type ContactType } from "@/lib/contact";

import IconPicker from "./icon-picker";
import { AdminPreview } from "./admin-preview";

type ContactValue = { hours?: string | null; floating?: boolean; channels?: ContactChannel[] } & Record<
    string,
    unknown
>;

/** ช่องทางติดต่อหลายช่องทาง: เพิ่ม ลบ เรียงลำดับ เลือกไอคอน เปิด/ปิดทีละช่องทาง */
export default function ContactEditor({ value }: { value: ContactValue }) {
    const router = useRouter();
    const [hours, setHours] = useState(value.hours ?? "");
    const [floating, setFloating] = useState(value.floating !== false);
    const [rows, setRows] = useState<ContactChannel[]>(() =>
        value.channels?.length ? value.channels : contactChannels(value as never),
    );
    const [pending, start] = useTransition();
    const shown = rows.filter((row) => row.enabled && row.value.trim());
    const setRow = (i: number, patch: Partial<ContactChannel>) =>
        setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    const move = (i: number, d: -1 | 1) =>
        setRows((r) => {
            const j = i + d;
            if (j < 0 || j >= r.length) return r;
            const next = [...r];
            [next[i], next[j]] = [next[j]!, next[i]!];
            return next;
        });

    return (
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card shadow-sm p-6">
            <AdminPreview
                title="พรีวิวช่องทางติดต่อ"
                caption={
                    floating ? "ช่องทางที่เปิดใช้จะแสดงในหน้าติดต่อและปุ่มลอยขวาล่าง" : "ช่องทางที่เปิดใช้จะแสดงในหน้าติดต่อ ส่วนปุ่มลอยปิดอยู่"
                }
            >
                {hours.trim() && (
                    <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">เวลาทำการ {hours}</p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                    {shown.map((row, index) => (
                        <div
                            key={index}
                            className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm"
                        >
                            <AppIcon
                                name={row.icon || CONTACT_META[row.type].icon}
                                className="size-5 shrink-0 text-primary"
                            />
                            <div className="min-w-0 break-words">
                                <p className="font-medium">{row.label || CONTACT_META[row.type].label}</p>
                                <p className="break-all text-xs text-muted-foreground">{row.value}</p>
                            </div>
                        </div>
                    ))}
                    {shown.length === 0 && (
                        <p className="text-sm text-muted-foreground">เปิดและกรอกช่องทางติดต่อเพื่อดูตัวอย่าง</p>
                    )}
                </div>
            </AdminPreview>
            <label className="flex flex-col gap-1 text-sm">
                เวลาทำการ
                <Input value={hours} onChange={(e) => setHours(e.target.value)} placeholder="ทุกวัน 09:00–24:00" />
            </label>
            <label className="flex items-center gap-3 text-sm font-medium">
                <input
                    type="checkbox"
                    checked={floating}
                    onChange={(e) => setFloating(e.target.checked)}
                    className="size-4 accent-[var(--primary)]"
                />
                แสดงปุ่มติดต่อลอยมุมขวาล่างทุกหน้า
            </label>

            <div className="flex flex-col gap-3">
                <p className="text-sm font-medium">ช่องทาง ({rows.length}/20) · ลำดับบนสุดแสดงก่อน</p>
                {rows.map((row, i) => {
                    const meta = CONTACT_META[row.type];
                    return (
                        <div
                            key={i}
                            className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[auto_1fr_1fr] sm:items-end"
                            style={{ borderLeft: `4px solid ${BRAND_COLORS[row.type] ?? "var(--primary)"}` }}
                        >
                            <span
                                className="hidden size-12 place-items-center rounded-full text-white sm:grid"
                                style={{ background: BRAND_COLORS[row.type] }}
                            >
                                <AppIcon name={row.icon || meta.icon} className="size-6" />
                            </span>
                            <label className="flex flex-col gap-1 text-xs">
                                ประเภท
                                <select
                                    value={row.type}
                                    onChange={(e) => {
                                        const type = e.target.value as ContactType;
                                        setRow(i, {
                                            type,
                                            icon: CONTACT_META[type].icon,
                                            label:
                                                row.label === meta.label || !row.label
                                                    ? CONTACT_META[type].label
                                                    : row.label,
                                        });
                                    }}
                                    className="h-12 rounded-md border border-input bg-card px-3 text-sm"
                                >
                                    {Object.entries(CONTACT_META).map(([k, m]) => (
                                        <option key={k} value={k}>
                                            {m.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="flex flex-col gap-1 text-xs">
                                ชื่อที่แสดง
                                <Input value={row.label} onChange={(e) => setRow(i, { label: e.target.value })} />
                            </label>
                            <label className="flex flex-col gap-1 text-xs sm:col-span-2 sm:col-start-2">
                                {row.type === "phone" ? "เบอร์โทร" : row.type === "email" ? "อีเมล" : "ลิงก์ / ไอดี"}
                                <Input
                                    value={row.value}
                                    placeholder={meta.placeholder}
                                    onChange={(e) => setRow(i, { value: e.target.value })}
                                />
                            </label>
                            <div className="flex flex-col gap-1 text-xs sm:col-start-2">
                                ไอคอน
                                <IconPicker value={row.icon || meta.icon} onChange={(icon) => setRow(i, { icon })} />
                            </div>
                            <div className="flex items-center justify-end gap-1">
                                <label className="mr-auto flex items-center gap-2 text-sm sm:mr-2">
                                    <input
                                        type="checkbox"
                                        checked={row.enabled}
                                        onChange={(e) => setRow(i, { enabled: e.target.checked })}
                                        className="size-4 accent-[var(--primary)]"
                                    />
                                    แสดง
                                </label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label="เลื่อนขึ้น"
                                    onClick={() => move(i, -1)}
                                >
                                    <ArrowUp aria-hidden="true" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label="เลื่อนลง"
                                    onClick={() => move(i, 1)}
                                >
                                    <ArrowDown aria-hidden="true" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`ลบ ${row.label}`}
                                    onClick={() => setRows((r) => r.filter((_, j) => j !== i))}
                                >
                                    <Trash2 aria-hidden="true" />
                                </Button>
                            </div>
                        </div>
                    );
                })}
                <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    className="w-fit"
                    disabled={rows.length >= 20}
                    onClick={() =>
                        setRows((r) => [
                            ...r,
                            { type: "line", label: "LINE", value: "", icon: "brand:line", enabled: true },
                        ])
                    }
                >
                    <Plus aria-hidden="true" /> เพิ่มช่องทาง
                </Button>
            </div>

            <div className="flex items-center gap-3 border-t border-border pt-4">
                <Button
                    type="button"
                    loading={pending}
                    onClick={() =>
                        start(async () => {
                            const channels = rows.filter((r) => r.value.trim());
                            const r = await saveSetting("contact", { hours: hours || null, floating, channels });
                            toast.result(r, "บันทึกแล้ว");
                            if (r.ok) {
                                setRows(channels);
                                router.refresh();
                            }
                        })
                    }
                >
                    บันทึก
                </Button>
            </div>
        </div>
    );
}
