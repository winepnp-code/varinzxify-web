"use client";

import { Lock, LockOpen, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveMailInbox, testMailInbox, unlockMailInbox } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { PreviewRows } from "./admin-preview";

/** ข้อมูลจาก API GET /admin/mail-codes/inbox (ไม่มีรหัสผ่าน) */
export type MailInboxView = {
    configured: boolean;
    host: string | null;
    port: number | null;
    secure: boolean;
    username: string | null;
    mailbox: string | null;
    locked: boolean;
    locked_at: string | null;
    updated_at: string | null;
    can_edit: boolean;
    unlock_phrase: string;
};

const when = (s: string | null) =>
    s ? new Date(s).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "-";

/**
 * การ์ด "กล่องอีเมลรับรหัส" (หน้า /admin/mail-codes) — ตั้ง IMAP ของอีเมลร้านที่บริการต่างๆ ส่งรหัสมา
 *   บันทึกแล้วล็อกทันที · ปลดล็อกต้อง super_admin + พิมพ์ "ปลดล็อก" · ทดสอบล็อกอินได้
 * ส่ง → app/actions/admin.ts (saveMailInbox / unlockMailInbox / testMailInbox)
 *     → API varinzxify-api/src/modules/mail-codes/mail-code.service.ts
 */
export default function MailInboxCard({ c }: { c: MailInboxView }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [f, setF] = useState({
        host: c.host ?? "imap.gmail.com",
        port: String(c.port ?? 993),
        secure: c.secure,
        username: "",
        password: "",
        mailbox: c.mailbox ?? "INBOX",
    });
    const [errs, setErrs] = useState<Record<string, string[] | undefined>>({});
    const [unlockOpen, setUnlockOpen] = useState(false);
    const [phrase, setPhrase] = useState("");
    const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
    const editing = c.can_edit && !c.locked;

    function save() {
        start(async () => {
            if (
                !(await confirm({
                    title: "พรีวิวก่อนบันทึกกล่องอีเมลรับรหัส",
                    description: "ระบบอ่านรหัสจากกล่องที่เลือกเพื่อใช้ในหน้ารับรหัสยืนยัน และล็อกการตั้งค่าทันทีที่บันทึก",
                    confirmText: "บันทึกและล็อก",
                    cancelText: "กลับไปแก้ไข",
                    body: (
                        <PreviewRows
                            rows={[
                                { label: "เซิร์ฟเวอร์ IMAP", value: `${f.host}:${Number(f.port) || 993}` },
                                { label: "การเชื่อมต่อเข้ารหัส", value: f.secure ? "เปิด" : "ปิด" },
                                { label: "ชื่อผู้ใช้", value: f.username || "—" },
                                { label: "รหัสผ่าน", value: f.password ? "กรอกแล้ว · ซ่อนในพรีวิว" : "—" },
                                { label: "กล่องอีเมล", value: f.mailbox || "—" },
                            ]}
                        />
                    ),
                }))
            )
                return;
            const r = await saveMailInbox({ ...f, port: Number(f.port) || 993 });
            setErrs(r.ok ? {} : (r.fieldErrors ?? {}));
            toast.result(r, "บันทึกแล้ว · ล็อกกล่องอีเมลแล้ว");
            if (r.ok) {
                setF({ ...f, password: "" });
                router.refresh();
            }
        });
    }
    function test() {
        start(async () => {
            const r = await testMailInbox();
            if (!r.ok) return void toast.error(r.message);
            if (r.data.ok) toast.success(r.data.message);
            else toast.error(r.data.message);
        });
    }
    function unlock() {
        start(async () => {
            const r = await unlockMailInbox(phrase);
            toast.result(r, "ปลดล็อกแล้ว แก้ไขแล้วกดบันทึกเพื่อล็อกอีกครั้ง");
            if (r.ok) {
                setUnlockOpen(false);
                setPhrase("");
                router.refresh();
            }
        });
    }

    return (
        <section aria-labelledby="inbox" className="mb-6 space-y-4 rounded-2xl border border-border bg-card shadow-sm p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="inbox" className="flex items-center gap-2 font-medium">
                    <Mail className="size-4 text-primary" aria-hidden /> กล่องอีเมลรับรหัส (IMAP)
                </h2>
                {c.locked ? (
                    <Badge tone="mint" className="inline-flex items-center gap-1">
                        <Lock className="size-3" aria-hidden /> ล็อกอยู่
                    </Badge>
                ) : c.configured ? (
                    <Badge tone="peach" className="inline-flex items-center gap-1">
                        <LockOpen className="size-3" aria-hidden /> ปลดล็อกอยู่ (แก้ไขได้)
                    </Badge>
                ) : (
                    <Badge tone="peach">ยังไม่ได้ตั้งค่า</Badge>
                )}
            </div>

            {editing ? (
                <form
                    className="grid gap-3 sm:grid-cols-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save();
                    }}
                >
                    <div className="space-y-1">
                        <Label htmlFor="mi-host">เซิร์ฟเวอร์ IMAP</Label>
                        <Input id="mi-host" value={f.host} onChange={set("host")} required />
                        <FieldError>{errs.host?.[0]}</FieldError>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                            <Label htmlFor="mi-port">พอร์ต</Label>
                            <Input id="mi-port" value={f.port} onChange={set("port")} inputMode="numeric" required />
                        </div>
                        <label className="flex items-end gap-2 pb-3 text-sm">
                            <input
                                type="checkbox"
                                checked={f.secure}
                                onChange={(e) => setF({ ...f, secure: e.target.checked })}
                                className="size-4 accent-primary"
                            />
                            SSL/TLS
                        </label>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="mi-user">อีเมล / ชื่อผู้ใช้</Label>
                        <Input id="mi-user" value={f.username} onChange={set("username")} autoComplete="off" required />
                        <FieldError>{errs.username?.[0]}</FieldError>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="mi-pass">รหัสผ่าน (Gmail ใช้รหัสผ่านแอป)</Label>
                        <Input
                            id="mi-pass"
                            type="password"
                            value={f.password}
                            onChange={set("password")}
                            autoComplete="new-password"
                            required
                        />
                        <FieldError>{errs.password?.[0]}</FieldError>
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor="mi-box">โฟลเดอร์ที่ค้น</Label>
                        <Input id="mi-box" value={f.mailbox} onChange={set("mailbox")} required />
                        <p className="text-xs text-muted-foreground">
                            ปกติ INBOX · Gmail ที่ตั้งตัวกรองข้ามกล่องจดหมาย ใช้ [Gmail]/All Mail
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                        <Button type="submit" loading={pending}>
                            <Lock className="size-4" aria-hidden /> บันทึกและล็อก
                        </Button>
                        <p className="text-xs text-muted-foreground">รหัสผ่านเข้ารหัสก่อนเก็บ ไม่แสดงกลับมาอีก</p>
                    </div>
                </form>
            ) : c.configured ? (
                <div className="space-y-1 text-sm">
                    <p>
                        <span className="font-mono">{c.username}</span> @ {c.host}:{c.port} {c.secure ? "(SSL)" : ""} ·
                        โฟลเดอร์ {c.mailbox}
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
                        title="ปลดล็อกกล่องอีเมลรับรหัส"
                        description="การปลดล็อกถูกบันทึกใน audit log และแจ้งเตือน super admin ทุกคน · ระหว่างปลดล็อก ระบบยังใช้ค่าเดิมจนกว่าจะบันทึกใหม่"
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
                            <Label htmlFor="mi-unlock">
                                พิมพ์คำว่า <b>{c.unlock_phrase}</b> เพื่อยืนยัน
                            </Label>
                            <Input
                                id="mi-unlock"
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
