import { cn } from "@/lib/utils";

import { dt, thb } from "./ui";

/**
 * ประวัติเงิน 1 รายการในหลังบ้าน: ทำอะไร · เท่าไร · ยอดก่อน → หลัง · ใครทำ · เมื่อไร
 * ใช้ที่: แผงจัดการในหน้ารายชื่อ (member-manage.tsx) และหน้าสมาชิก (app/admin/customers/[id]/page.tsx)
 * ข้อมูลจาก API GET /admin/customers/:id/wallet (wallet.service.ts history) · ลูกค้าไม่เห็นชื่อทีมงาน
 */
export interface WalletEntryData {
    id: string;
    reason: string;
    delta_satang: number;
    balance_after: number;
    note: string | null;
    created_at: string;
    /** มีรายการต้นทาง (ออเดอร์/เติมเงิน) = ไม่ใช่ยอดที่ทีมงานปรับเอง */
    ref_id: string | null;
    actor: { display_name: string | null; username: string | null; customer_code: string } | null;
}

function title(t: WalletEntryData) {
    if (t.reason === "topup") return "เติมเงิน";
    if (t.reason === "purchase") return "ซื้อสินค้า";
    if (t.reason === "refund") return "คืนเครดิต";
    return t.delta_satang > 0 ? "เพิ่มเงิน" : "หักเงิน";
}

/** ชื่อคนทำรายการ · null = ลูกค้าหรือระบบทำเอง ไม่ต้องแสดง */
function who(t: WalletEntryData) {
    const manual = !t.ref_id && (t.reason === "adjust" || t.reason === "refund");
    if (!t.actor) return manual ? "โดย ไม่ทราบผู้ทำรายการ" : null;
    const name = t.actor.display_name || t.actor.customer_code;
    const user = t.actor.username && t.actor.username !== name ? ` (@${t.actor.username})` : "";
    return `${t.reason === "topup" ? "อนุมัติโดย" : "โดย"} ${name}${user}`;
}

export function WalletEntry({ t, className }: { t: WalletEntryData; className?: string }) {
    const plus = t.delta_satang > 0;
    const by = who(t);
    return (
        <li className={cn("flex items-start justify-between gap-3 py-2 text-sm", className)}>
            <span className="min-w-0">
                <span className="block font-medium leading-snug">{title(t)}</span>
                {by && <span className="block text-xs leading-snug wrap-anywhere">{by}</span>}
                <span className="block text-xs leading-snug text-muted-foreground wrap-anywhere">
                    {dt(t.created_at)}
                    {t.note ? ` · ${t.note}` : ""}
                </span>
            </span>
            <span className="shrink-0 text-right tabular-nums">
                <b className={plus ? "text-success" : "text-destructive"}>
                    {plus ? "+" : "−"}
                    {thb(Math.abs(t.delta_satang))}
                </b>
                <span className="block text-xs text-muted-foreground">
                    {thb(t.balance_after - t.delta_satang)} → {thb(t.balance_after)}
                </span>
            </span>
        </li>
    );
}
