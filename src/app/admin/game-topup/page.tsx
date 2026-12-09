import Link from "next/link";

import GameCatalog from "@/components/features/admin/game-topup-catalog";
import { AdminHeader } from "@/components/features/admin/ui";
import WepayConnection from "@/components/features/admin/wepay-connection";
import { Badge } from "@/components/ui/badge";
import { gameTopupApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { getCategories } from "@/lib/data";

export const metadata = { title: "เติมเกม (wePAY)" };

/**
 * หลังบ้านเติมเกมผ่าน wePAY (สิทธิ์ orders.manage + products.manage สำหรับนำเข้า)
 *   สถานะเชื่อมต่อ/ยอดเงิน: API GET /admin/game-topup/provider
 *   ตั้ง ชื่อผู้ใช้/รหัสผ่าน/IP wePAY เอง (บันทึกแล้วล็อก): GET/PUT /admin/game-topup/connection → wepay-connection.tsx
 *   รายชื่อเกม wePAY + นำเข้าเป็นสินค้า: GET /admin/game-topup/catalog · POST /admin/game-topup/import
 *   เปิด/ปิดขายจริง + % กำไร: /admin/settings/game_topup · งานค้างตรวจ: /admin/game-delivery
 * คู่มือเชื่อมต่อ: varinzxify-api/src/modules/game-topup/README.md
 */
export default async function AdminGameTopup() {
    const actor = await requireStaff("orders.manage");
    const canImport = actor.permissions.has("products.manage");
    const [p, conn, catalog, categories] = await Promise.all([
        gameTopupApi.provider(),
        gameTopupApi.connection(),
        canImport ? gameTopupApi.catalog().catch(() => null) : Promise.resolve(null),
        getCategories(),
    ]);

    return (
        <>
            <AdminHeader
                title="เติมเกม (wePAY)"
                subtitle="ลูกค้าเลือกเกม กรอก UID จ่ายด้วยยอดเงิน → ระบบส่งให้ wePAY เติมอัตโนมัติ → ไม่สำเร็จคืนเงินเข้ากระเป๋าเอง"
                actions={
                    <Link href="/admin/game-delivery" className="text-sm text-primary hover:underline">
                        คิวเติมเกม →
                    </Link>
                }
            />

            <section aria-labelledby="conn" className="mb-6 grid gap-4 md:grid-cols-3">
                <div className="space-y-2 rounded-xl border border-border bg-card p-4">
                    <h2 id="conn" className="font-medium">
                        การเชื่อมต่อ
                    </h2>
                    {p.configured ? (
                        <Badge tone="mint">
                            ตั้งค่า wePAY ครบแล้ว{p.source === "env" ? " (env เซิร์ฟเวอร์)" : " (หลังบ้าน)"}
                        </Badge>
                    ) : (
                        <>
                            <Badge tone="peach">ยังตั้งค่าไม่ครบ</Badge>
                            <p className="text-sm text-muted-foreground">กรอกชื่อผู้ใช้/รหัสผ่าน/IP ในการ์ด “เชื่อมต่อ wePAY” ด้านล่าง</p>
                        </>
                    )}
                    <p className="text-sm">
                        ขายจริง:{" "}
                        {p.live ? <Badge tone="mint">เปิด</Badge> : <Badge tone="neutral">ปิด</Badge>}{" "}
                        <Link href="/admin/settings/game_topup" className="text-primary hover:underline">
                            เปิด/ปิด · % กำไร
                        </Link>
                    </p>
                </div>
                <div className="space-y-1 rounded-xl border border-border bg-card p-4">
                    <h2 className="font-medium">ยอดเงินใน wePAY</h2>
                    <p className="text-2xl font-semibold">
                        {p.balance_baht !== null ? `฿${p.balance_baht.toLocaleString("th-TH", { minimumFractionDigits: 2 })}` : "-"}
                    </p>
                    {p.balance_error && <p className="text-sm text-destructive">{p.balance_error}</p>}
                    <p className="text-xs text-muted-foreground">ยอดไม่พอ งานจะค้างตรวจ — เติมเงิน wePAY แล้วกด “ลองใหม่” ที่คิวเติมเกม</p>
                </div>
                <div className="space-y-1 rounded-xl border border-border bg-card p-4">
                    <h2 className="font-medium">Callback URL</h2>
                    <p className="text-sm break-all text-muted-foreground">{p.callback_url}</p>
                    <p className="text-xs text-muted-foreground">
                        ระบบส่ง URL นี้ (พร้อมรหัสลับที่สุ่มเก็บไว้) ให้ wePAY ทุกรายการเอง ไม่ต้องตั้งที่ wePAY
                    </p>
                </div>
            </section>

            <WepayConnection c={conn} />

            {canImport &&
                (catalog ? (
                    <GameCatalog
                        games={catalog}
                        categories={categories.filter((c) => c.kind === "game").map((c) => ({ id: c.id, name: c.name }))}
                        allCategories={categories.map((c) => ({ id: c.id, name: c.name }))}
                        markup={p.settings.markup_percent}
                    />
                ) : (
                    <p className="rounded-xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
                        โหลดรายชื่อเกมจาก wePAY ไม่ได้ ลองใหม่ภายหลัง
                    </p>
                ))}
        </>
    );
}
