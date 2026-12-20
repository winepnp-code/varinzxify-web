import Link from "next/link";

import { FontRevokeButton } from "@/components/features/admin/font-revoke-button";
import { AdminHeader, DataTable, flat, Pager, SearchBar } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { fontApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ใบอนุญาตฟอนต์" };

const STATUS = {
    active: { label: "ใช้งานได้", tone: "mint" },
    upgraded: { label: "อัปเกรดแล้ว", tone: "peach" },
    revoked: { label: "เพิกถอน", tone: "pink" },
} as const;

type Row = {
    id: string;
    license_no: string;
    status: keyof typeof STATUS;
    tier_snapshot: { name: string };
    holder_name: string | null;
    email: string;
    issued_at: string;
    order_id: string;
    download_count: number;
    revoke_reason: string | null;
    font: { name: string; slug: string } | null;
};

/**
 * ใบอนุญาตฟอนต์ที่ออกแล้วทั้งหมด (ค้นด้วยเลขใบ VZF-… หรืออีเมล) + เพิกถอน
 * API GET /admin/fonts/licenses (varinzxify-api/src/modules/fonts/font.admin.ts) · คู่มือ modules/fonts/README.md
 */
export default async function AdminFontLicenses({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    await requireStaff("orders.manage");
    const sp = flat(await searchParams);
    const { items, meta } = await fontApi.adminLicenses({ q: sp.q, page: Number(sp.page) || 1 });
    const rows = items as unknown as Row[];
    return (
        <>
            <AdminHeader
                title="ใบอนุญาตฟอนต์"
                subtitle="ออกอัตโนมัติเมื่อลูกค้าชำระเงิน · ยอดโหลดสูงผิดปกติอาจเป็นการแชร์ไฟล์"
                actions={
                    <div className="flex gap-3 text-sm">
                        <Link href="/admin/r/font_license_tiers" className="text-primary hover:underline">
                            ประเภทใบอนุญาต
                        </Link>
                        <Link href="/fonts/verify" className="text-primary hover:underline">
                            หน้าตรวจสอบ →
                        </Link>
                    </div>
                }
            />
            <SearchBar q={sp.q} placeholder="เลขใบ VZF-… หรืออีเมลลูกค้า" />
            <DataTable
                rows={rows}
                empty="ยังไม่มีใบอนุญาต"
                columns={[
                    {
                        label: "เลขที่",
                        cell: (r) => (
                            <span className="flex flex-col">
                                <span className="font-mono font-semibold">{r.license_no}</span>
                                <span className="text-xs text-muted-foreground">
                                    {new Date(r.issued_at).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok" })}
                                </span>
                            </span>
                        ),
                    },
                    { label: "ฟอนต์", cell: (r) => r.font?.name ?? "-" },
                    { label: "สิทธิ์", cell: (r) => r.tier_snapshot.name },
                    {
                        label: "ผู้ถือ / อีเมล",
                        cell: (r) => (
                            <span className="flex flex-col">
                                <span>{r.holder_name ?? "-"}</span>
                                <span className="text-xs text-muted-foreground">{r.email}</span>
                            </span>
                        ),
                    },
                    { label: "โหลด", cell: (r) => `${r.download_count} ครั้ง` },
                    {
                        label: "สถานะ",
                        cell: (r) => (
                            <span className="flex flex-col gap-1">
                                <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                                {r.revoke_reason && (
                                    <span className="text-xs text-muted-foreground">{r.revoke_reason}</span>
                                )}
                            </span>
                        ),
                    },
                    {
                        label: "",
                        cell: (r) => (
                            <span className="flex items-center gap-3">
                                <Link
                                    href={`/admin/orders/${r.order_id}`}
                                    className="text-sm text-primary hover:underline"
                                >
                                    ออเดอร์
                                </Link>
                                {r.status === "active" && <FontRevokeButton id={r.id} licenseNo={r.license_no} />}
                            </span>
                        ),
                    },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
