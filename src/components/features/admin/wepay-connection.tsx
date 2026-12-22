"use client";

import { Lock, LockOpen, PlugZap, ShieldCheck, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveWepayConnection, testWepayConnection, unlockWepayConnection } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { PreviewRows } from "./admin-preview";

/** ข้อมูลจาก API GET /admin/game-topup/connection (ไม่มีรหัสผ่าน) */
export type WepayConnectionView = {
    source: "env" | "admin" | "none";
    configured: boolean;
    username: string | null;
    server_ip: string | null;
    current_ip: string | null;
    ip_match: boolean | null;
    /** true = ตั้ง WEPAY_PROXY_URL แล้ว → การเรียก wePAY ทุกครั้งออกผ่าน proxy (current_ip = IP ของ proxy) */
    via_proxy?: boolean;
    locked: boolean;
    locked_at: string | null;
    updated_at: string | null;
    can_edit: boolean;
    api_url: string;
    api_public: boolean;
    unlock_phrase: string;
};

const when = (s: string | null) =>
    s ? new Date(s).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "-";

/**
 * การ์ด "เชื่อมต่อ wePAY" ในหน้า /admin/game-topup — เจ้าของร้านตั้ง ชื่อผู้ใช้ / รหัสผ่าน / IP เซิร์ฟเวอร์ เอง
 *   บันทึกแล้วล็อกทันที (แก้ไม่ได้จนกว่า super_admin จะปลดล็อก + พิมพ์ "ปลดล็อก")
 *   แสดง IP ขาออกของเซิร์ฟเวอร์ตอนนี้ เทียบกับ IP ที่ลงทะเบียนกับ wePAY (ไม่ตรง = wePAY ปฏิเสธ รหัส 20005)
 * ส่ง → app/actions/admin.ts (saveWepayConnection / unlockWepayConnection / testWepayConnection)
 *     → API varinzxify-api/src/modules/game-topup/game-topup.connection.ts
 */
export default function WepayConnection({ c }: { c: WepayConnectionView }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [ip, setIp] = useState(c.server_ip ?? c.current_ip ?? "");
    const [errs, setErrs] = useState<Record<string, string[] | undefined>>({});
    const [unlockOpen, setUnlockOpen] = useState(false);
    const [phrase, setPhrase] = useState("");

    const editing = c.can_edit && !c.locked;

    function save() {
        start(async () => {
            const ok = await confirm({
                title: "พรีวิวก่อนบันทึกการเชื่อมต่อ wePAY",
                description: "ระบบใช้ข้อมูลนี้สำหรับส่งงานเติมเกมและล็อกการตั้งค่าทันที ต้องใช้ IP ที่ลงทะเบียนกับ wePAY",
                confirmText: "บันทึกและล็อก",
                cancelText: "กลับไปแก้ไข",
                body: (
                    <PreviewRows
                        rows={[
                            { label: "ชื่อผู้ใช้", value: username.trim() || "—" },
                            { label: "รหัสผ่าน", value: password ? "กรอกแล้ว · ซ่อนในพรีวิว" : "—" },
                            { label: "IP ที่ลงทะเบียน", value: ip.trim() || "—" },
                        ]}
                    />
                ),
            });
            if (!ok) return;
            const r = await saveWepayConnection({ username: username.trim(), password, server_ip: ip.trim() });
            setErrs(r.ok ? {} : (r.fieldErrors ?? {}));
            toast.result(r, "บันทึกแล้ว · ล็อกการเชื่อมต่อแล้ว");
            if (r.ok) {
                setPassword("");
                router.refresh();
            }
        });
    }

    function test() {
        start(async () => {
            const r = await testWepayConnection();
            if (!r.ok) return void toast.error(r.message);
            if (r.data.ok)
                toast.success(`${r.data.message} · ยอดเงิน ฿${(r.data.balance_baht ?? 0).toLocaleString("th-TH")}`);
            else toast.error(r.data.message);
        });
    }

    function unlock() {
        start(async () => {
            const r = await unlockWepayConnection(phrase);
            toast.result(r, "ปลดล็อกแล้ว แก้ไขแล้วกดบันทึกเพื่อล็อกอีกครั้ง");
            if (r.ok) {
                setUnlockOpen(false);
                setPhrase("");
                router.refresh();
            }
        });
    }

    return (
        <section aria-labelledby="wepay-conn" className="mb-6 space-y-4 rounded-2xl border border-border bg-card shadow-sm p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="wepay-conn" className="flex items-center gap-2 font-medium">
                    <PlugZap className="size-4 text-primary" aria-hidden />
                    เชื่อมต่อ wePAY (ชื่อผู้ใช้ · รหัสผ่าน · IP เซิร์ฟเวอร์)
                </h2>
                {c.locked ? (
                    <Badge tone="mint" className="inline-flex items-center gap-1">
                        <Lock className="size-3" aria-hidden /> ล็อกอยู่
                    </Badge>
                ) : c.source === "none" ? (
                    <Badge tone="peach">ยังไม่ได้ตั้งค่า</Badge>
                ) : (
                    <Badge tone="peach" className="inline-flex items-center gap-1">
                        <LockOpen className="size-3" aria-hidden /> ปลดล็อกอยู่ (แก้ไขได้)
                    </Badge>
                )}
            </div>

            {/* IP ของเซิร์ฟเวอร์ตอนนี้ เทียบกับที่ลงทะเบียน */}
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">IP ที่ลงทะเบียน (แจ้ง wePAY)</p>
                    <p className="font-mono text-lg">{c.server_ip ?? "-"}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                    {/* IP ที่ wePAY เห็นจริง: มี proxy = IP คงที่ของ proxy · ไม่มี = IP ของ Vercel (สุ่มเปลี่ยน) */}
                    <p className="text-xs text-muted-foreground">
                        {c.via_proxy
                            ? "IP ที่ wePAY เห็น (ออกผ่าน proxy · IP คงที่)"
                            : "IP ขาออกของเซิร์ฟเวอร์ API ตอนนี้ (สุ่มเปลี่ยน)"}
                    </p>
                    <p className="font-mono text-lg">{c.current_ip ?? "ตรวจไม่ได้"}</p>
                </div>
            </div>
            {c.via_proxy === false && (
                <p className="flex items-start gap-2 rounded-lg bg-pastel-peach p-3 text-sm text-warning">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                    หาก IP เซิร์ฟเวอร์เปลี่ยน wePAY อาจปฏิเสธรายการ (รหัส 20005) ตั้งค่า HTTPS Proxy ในโปรเจกต์ API แล้วแจ้ง IP คงที่ให้ wePAY
                </p>
            )}
            {c.via_proxy && !c.current_ip && (
                <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                    ตรวจ IP ผ่านพร็อกซีไม่ได้ ให้ผู้ดูแลตรวจการเชื่อมต่อ HTTPS และใบรับรองของ VPS ก่อนเปิดขาย
                </p>
            )}
            {c.ip_match === false && (
                <p
                    role="alert"
                    className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                >
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                    IP ตอนนี้ไม่ตรงกับที่ลงทะเบียน — wePAY จะปฏิเสธการเติม (รหัส 20005) · ตรวจว่าเซิร์ฟเวอร์ใช้ IP คงที่ หรือแจ้ง IP ใหม่ให้
                    wePAY แล้วปลดล็อกมาแก้
                </p>
            )}
            {c.ip_match === true && (
                <p className="flex items-center gap-2 text-sm text-success">
                    <ShieldCheck className="size-4" aria-hidden /> IP ตรงกับที่ลงทะเบียน
                </p>
            )}
            {!c.api_public && (
                <p className="rounded-lg bg-pastel-peach p-3 text-sm text-warning">
                    URL ของ API ตอนนี้คือ {c.api_url} — wePAY เรียกกลับมาแจ้งผลที่ localhost ไม่ได้ ต้องตั้ง API_URL
                    เป็นโดเมนจริงก่อนเปิดขาย
                </p>
            )}

            {c.source === "env" ? (
                <p className="text-sm text-muted-foreground">
                    ตั้งค่าผ่าน env ของเซิร์ฟเวอร์อยู่ (ชื่อผู้ใช้ {c.username}) — ล็อกถาวร แก้ได้ที่เซิร์ฟเวอร์เท่านั้น
                </p>
            ) : editing ? (
                <form
                    className="grid gap-3 sm:grid-cols-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save();
                    }}
                >
                    <div className="space-y-1">
                        <Label htmlFor="wp-user">ชื่อผู้ใช้ wePAY</Label>
                        <Input
                            id="wp-user"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="off"
                            required
                            maxLength={100}
                        />
                        <FieldError>{errs.username?.[0]}</FieldError>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="wp-pass">รหัสผ่าน wePAY</Label>
                        <Input
                            id="wp-pass"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            required
                            maxLength={200}
                        />
                        <FieldError>{errs.password?.[0]}</FieldError>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="wp-ip">IP เซิร์ฟเวอร์ที่แจ้ง wePAY</Label>
                        <div className="flex gap-2">
                            <Input
                                id="wp-ip"
                                value={ip}
                                onChange={(e) => setIp(e.target.value)}
                                inputMode="decimal"
                                required
                                maxLength={45}
                                className="font-mono"
                            />
                            {c.current_ip && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-11 shrink-0"
                                    onClick={() => setIp(c.current_ip ?? "")}
                                >
                                    ใช้ IP ตอนนี้
                                </Button>
                            )}
                        </div>
                        <FieldError>{errs.server_ip?.[0]}</FieldError>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
                        <Button type="submit" loading={pending}>
                            <Lock className="size-4" aria-hidden /> บันทึกและล็อก
                        </Button>
                        <p className="text-xs text-muted-foreground">
                            รหัสผ่านเข้ารหัสก่อนเก็บ ไม่แสดงกลับมาอีก · บันทึกแล้วล็อกทันที
                        </p>
                    </div>
                </form>
            ) : c.source === "admin" ? (
                <div className="space-y-1 text-sm">
                    <p>
                        ชื่อผู้ใช้: <span className="font-mono">{c.username}</span> · รหัสผ่าน: ••••••••
                    </p>
                    <p className="text-muted-foreground">
                        ล็อกเมื่อ {when(c.locked_at)} · แก้ล่าสุด {when(c.updated_at)}
                    </p>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">ยังไม่ได้ตั้งค่า — ให้เจ้าของระบบ (super admin) เป็นผู้ตั้ง</p>
            )}

            <div className="flex flex-wrap gap-2">
                {c.configured && (
                    <Button size="sm" variant="soft" loading={pending} onClick={test}>
                        ทดสอบเชื่อมต่อ
                    </Button>
                )}
                {c.can_edit && c.locked && (
                    <Modal
                        open={unlockOpen}
                        onOpenChange={setUnlockOpen}
                        trigger={
                            <Button size="sm" variant="ghost">
                                <LockOpen className="size-4" aria-hidden /> ปลดล็อกเพื่อแก้ไข
                            </Button>
                        }
                        title="ปลดล็อกการเชื่อมต่อ wePAY"
                        description="การปลดล็อกจะถูกบันทึกใน audit log และแจ้งเตือน super admin ทุกคน · ระหว่างปลดล็อก การเติมเกมยังใช้ค่าเดิมจนกว่าจะบันทึกใหม่"
                        size="sm"
                        footer={
                            <Button
                                variant="dark"
                                loading={pending}
                                disabled={phrase.trim() !== c.unlock_phrase}
                                onClick={unlock}
                            >
                                ปลดล็อก
                            </Button>
                        }
                    >
                        <div className="space-y-1">
                            <Label htmlFor="wp-unlock">
                                พิมพ์คำว่า <b>{c.unlock_phrase}</b> เพื่อยืนยัน
                            </Label>
                            <Input
                                id="wp-unlock"
                                value={phrase}
                                onChange={(e) => setPhrase(e.target.value)}
                                autoComplete="off"
                            />
                        </div>
                    </Modal>
                )}
            </div>
        </section>
    );
}
