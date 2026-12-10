import { History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { GENDER_LABEL, PROFILE_FIELD_LABEL } from "@/lib/validators/profile";

/** 1 แถวประวัติ (ตาราง profile_history ← API users/profile-history.ts listProfileHistory) */
export interface HistoryItem {
    id: number;
    field: string;
    old_value: string | null;
    new_value: string | null;
    source: "self" | "admin" | "system";
    created_at: string;
    actor: { display_name: string | null; customer_code: string } | null;
}

const SOURCE: Record<HistoryItem["source"], { label: string; tone: "lavender" | "peach" | "neutral" }> = {
    self: { label: "ตนเอง", tone: "lavender" },
    admin: { label: "แอดมิน", tone: "peach" },
    system: { label: "ระบบ", tone: "neutral" },
};

/** แปลงค่าที่เก็บไว้เป็นข้อความอ่านง่าย (รูป = แค่บอกว่ามี/ไม่มี ไม่โชว์ path) */
function show(field: string, v: string | null) {
    if (v === null) return "—";
    if (field === "gender") return GENDER_LABEL[v] ?? v;
    if (field === "marketing_consent") return v === "true" ? "รับ" : "ไม่รับ";
    if (field === "avatar_path") return "รูปใหม่";
    if (field === "birth_date") return new Date(`${v}T00:00:00`).toLocaleDateString("th-TH", { dateStyle: "medium" });
    return v;
}

/**
 * รายการประวัติการแก้ไขบัญชี — ใช้ที่หน้าบัญชี → ความปลอดภัย และหลังบ้าน → สมาชิก
 * showActor = แสดงชื่อคนแก้ (หลังบ้าน)
 */
export function ProfileHistoryList({ items, showActor = false }: { items: HistoryItem[]; showActor?: boolean }) {
    if (!items.length) return <p className="text-sm text-muted-foreground">ยังไม่มีการเปลี่ยนแปลง</p>;
    return (
        <ol className="flex flex-col divide-y divide-border">
            {items.map((h) => {
                const s = SOURCE[h.source];
                // เหตุการณ์ที่ไม่มีค่าเดิม (รหัสผ่าน / ระงับบัญชี / ตั้งชื่อผู้ใช้ครั้งแรก) แสดงเฉพาะค่าใหม่
                const event = h.field === "password" || h.field === "banned";
                return (
                    <li key={h.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-3 text-sm">
                        <History aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p>
                                <span className="font-medium">{PROFILE_FIELD_LABEL[h.field] ?? h.field}</span>
                                {event ? (
                                    <span className="text-muted-foreground"> · {h.new_value ?? "เปลี่ยนแล้ว"}</span>
                                ) : (
                                    <span className="break-all text-muted-foreground">
                                        {" "}
                                        {show(h.field, h.old_value)} → <span className="text-foreground">{show(h.field, h.new_value)}</span>
                                    </span>
                                )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {new Date(h.created_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}
                                {showActor && h.actor && ` · โดย ${h.actor.display_name ?? h.actor.customer_code}`}
                            </p>
                        </div>
                        <Badge tone={s.tone}>{s.label}</Badge>
                    </li>
                );
            })}
        </ol>
    );
}
