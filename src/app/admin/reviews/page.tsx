import { MessageSquareReply, Pin, Star } from "lucide-react";
import Link from "next/link";

import { moderateReview, pinReview, replyReview, setReviewVisible } from "@/app/actions/admin";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { StatusToggle } from "@/components/features/admin/status-toggle";
import { AdminHeader, dt, flat, type SP } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";
import { cn } from "@/lib/utils";

export const metadata = { title: "จัดการรีวิว" };
type Row = {
    id: string;
    rating: number;
    body: string | null;
    status: "pending" | "published" | "rejected";
    reply: string | null;
    replied_at: string | null;
    pinned: boolean;
    created_at: string;
    product: { name: string };
    customer: { customer_code: string } | null;
    images: { storage_path: string }[];
};

const TABS = [
    { key: "pending", label: "รอตรวจ" },
    { key: "published", label: "แสดงอยู่" },
    { key: "rejected", label: "ซ่อนอยู่" },
] as const;

export default async function AdminReviews({ searchParams }: { searchParams: SP }) {
    await requireStaff("reviews.moderate");
    const sp = flat(await searchParams);
    const tab = TABS.find((t) => t.key === sp.status)?.key ?? "pending";
    const [rows, settings] = await Promise.all([adminApi.reviews(tab) as unknown as Promise<Row[]>, getSettings()]);
    return (
        <>
            <AdminHeader
                title="จัดการรีวิว"
                subtitle="อนุมัติตามความเหมาะสมของเนื้อหาเท่านั้น ไม่พิจารณาจากคะแนน · ซ่อน/แสดง ตอบกลับ และปักหมุดได้ทุกเมื่อ"
            />
            {!isOn(settings.features, "reviews") && (
                <p className="mb-4 rounded-xl bg-warning/15 px-4 py-2 text-sm text-warning">
                    ระบบรีวิวถูกปิดอยู่ — หน้าเว็บไม่แสดงรีวิวใด ๆ ·{" "}
                    <Link href="/admin/settings/features" className="underline">
                        เปิดระบบรีวิว
                    </Link>
                </p>
            )}
            <nav aria-label="สถานะรีวิว" className="mb-4 flex gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t.key}
                        href={`/admin/reviews?status=${t.key}`}
                        aria-current={tab === t.key ? "page" : undefined}
                        className={cn(
                            "rounded-full px-4 py-1.5 text-sm",
                            tab === t.key ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
                        )}
                    >
                        {t.label}
                    </Link>
                ))}
            </nav>
            {rows.length === 0 && (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    ไม่มีรีวิวในสถานะนี้
                </p>
            )}
            <ul className="grid gap-4 lg:grid-cols-2">
                {rows.map((r) => (
                    <li
                        key={r.id}
                        className={cn(
                            "flex flex-col gap-3 rounded-xl border bg-card p-5",
                            r.pinned ? "border-primary" : "border-border",
                        )}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <p className="flex flex-wrap items-center gap-1 text-sm" aria-label={`${r.rating} ดาว`}>
                                {Array.from({ length: 5 }, (_, i) => (
                                    <Star
                                        key={i}
                                        className={
                                            i < r.rating ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-muted"
                                        }
                                        aria-hidden="true"
                                    />
                                ))}
                                <span className="ms-2 text-muted-foreground">
                                    {r.product.name} · {r.customer?.customer_code} · {dt(r.created_at)}
                                </span>
                            </p>
                            {r.pinned && (
                                <span className="flex shrink-0 items-center gap-1 text-xs text-primary">
                                    <Pin className="size-3.5" aria-hidden="true" /> ปักหมุด
                                </span>
                            )}
                        </div>
                        <p className="whitespace-pre-line text-sm">{r.body || "—"}</p>
                        {r.images.length > 0 && (
                            <p className="text-xs text-muted-foreground">แนบรูป {r.images.length} รูป</p>
                        )}

                        {r.status === "pending" ? (
                            <div className="flex gap-2">
                                <ActionButton
                                    action={moderateReview.bind(null, r.id, "published")}
                                    label="เผยแพร่"
                                    variant="default"
                                    done="เผยแพร่แล้ว"
                                />
                                <ActionButton
                                    action={moderateReview.bind(null, r.id, "rejected")}
                                    label="ไม่เผยแพร่"
                                    confirm="ยืนยัน"
                                    done="ซ่อนแล้ว"
                                />
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-wrap items-center gap-4">
                                    <StatusToggle
                                        size="sm"
                                        checked={r.status === "published"}
                                        onLabel="แสดงหน้าเว็บ"
                                        offLabel="ซ่อนอยู่"
                                        onToggle={setReviewVisible.bind(null, r.id)}
                                    />
                                    {r.status === "published" && (
                                        <StatusToggle
                                            size="sm"
                                            checked={r.pinned}
                                            onLabel="ปักหมุดไว้บนสุด"
                                            offLabel="ไม่ปักหมุด"
                                            onToggle={pinReview.bind(null, r.id)}
                                        />
                                    )}
                                </div>
                                {r.reply && (
                                    <p className="flex gap-2 rounded-lg bg-muted/60 p-3 text-sm">
                                        <MessageSquareReply
                                            className="size-4 shrink-0 text-primary"
                                            aria-hidden="true"
                                        />
                                        <span className="whitespace-pre-line">{r.reply}</span>
                                    </p>
                                )}
                                <details className="text-sm">
                                    <summary className="cursor-pointer text-primary">
                                        {r.reply ? "แก้ไขคำตอบของร้าน" : "ตอบกลับรีวิว"}
                                    </summary>
                                    <div className="mt-2">
                                        <ActionForm
                                            action={replyReview.bind(null, r.id)}
                                            fields={[
                                                {
                                                    name: "reply",
                                                    label: "คำตอบของร้าน",
                                                    type: "textarea",
                                                    defaultValue: r.reply ?? "",
                                                    hint: "แสดงใต้รีวิวหน้าเว็บ · เว้นว่างแล้วบันทึกเพื่อลบคำตอบ",
                                                },
                                            ]}
                                            submit="บันทึกคำตอบ"
                                            reset={false}
                                        />
                                    </div>
                                </details>
                            </>
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}
