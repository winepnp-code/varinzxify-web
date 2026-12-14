"use client";

import { BookOpen, CheckCircle2, Clipboard, Gift, Link2, QrCode, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { checkLineStickerRecipient } from "@/app/actions/line-stickers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { lineStickerApi } from "@/lib/api/endpoints";
import { normalizeLineFriendLink } from "@/lib/validators/line-recipient";

type Mode = "self" | "gift";
type Method = "link" | "qr";
type Capabilities = Awaited<ReturnType<typeof lineStickerApi.quote>>["recipient_check"];
export type VerifiedRecipient = Awaited<ReturnType<typeof lineStickerApi.checkRecipient>> & { source: string };

const methods = [
    { key: "link", label: "ลิงก์เพิ่มเพื่อน", Icon: Link2 },
    { key: "qr", label: "รูป QR", Icon: QrCode },
] as const;

async function readRecipientQr(file: File) {
    if (file.size > 12 * 1024 * 1024) throw new Error("รูป QR ต้องมีขนาดไม่เกิน 12 MB");
    const { default: decode } = await import("jsqr");
    const bitmap = await createImageBitmap(file).catch(() => { throw new Error("เปิดรูป QR ไม่ได้"); });
    try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("เปิดรูป QR ไม่ได้");
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = decode(pixels.data, pixels.width, pixels.height)?.data;
        const link = decoded && normalizeLineFriendLink(decoded);
        if (!link) throw new Error("กรุณาเลือกรูป QR เพิ่มเพื่อนจาก LINE");
        return link;
    } finally {
        bitmap.close();
    }
}

export function LineRecipientFields({ productCode, capabilities, signedIn, disabled, verified, onVerified, onFriendLink }: {
    productCode: string;
    capabilities: Capabilities;
    signedIn: boolean;
    disabled: boolean;
    verified: VerifiedRecipient | null;
    onVerified: (result: VerifiedRecipient | null) => void;
    onFriendLink?: (value: string | null) => void;
}) {
    const [mode, setMode] = useState<Mode>("self");
    const [method, setMethod] = useState<Method>("link");
    const [linkInput, setLinkInput] = useState("");
    const [qrLink, setQrLink] = useState<string | null>(null);
    const [busy, setBusy] = useState<"qr" | "verify" | null>(null);
    const [error, setError] = useState("");
    const [ready, setReady] = useState(false);
    const sequence = useRef(0);
    useEffect(() => {
        setReady(true);
        return () => { sequence.current += 1; };
    }, []);
    const atDelivery = Boolean(onFriendLink);
    const checkAvailable = signedIn && capabilities.available;
    const manualLink = normalizeLineFriendLink(linkInput);
    const manualLinkInvalid = Boolean(linkInput.trim()) && !manualLink;

    function reset(nextLink = "") {
        sequence.current += 1;
        onVerified(null);
        onFriendLink?.(normalizeLineFriendLink(nextLink));
        setLinkInput(nextLink);
        setQrLink(null);
        setError("");
        setBusy(null);
        return sequence.current;
    }

    function selectMethod(next: Method) {
        if (next === method) return;
        reset();
        setMethod(next);
    }

    async function pasteLink() {
        const task = sequence.current;
        try {
            const value = await navigator.clipboard.readText();
            if (sequence.current === task) reset(value.trim().slice(0, 128));
        } catch {
            if (sequence.current === task) setError("เปิดคลิปบอร์ดไม่ได้ กรุณาวางลิงก์ในช่องกรอก");
        }
    }

    async function verify(link: string, task: number) {
        setError("");
        setBusy("verify");
        try {
            const result = await checkLineStickerRecipient({ product_code: productCode, method: "link", recipient: link });
            if (sequence.current !== task) return;
            if (result.ok) onVerified({ ...result.data, source: link });
            else setError(result.message);
        } catch {
            if (sequence.current === task) setError("ตรวจสอบชื่อผู้รับไม่สำเร็จ กรุณาลองใหม่");
        } finally {
            if (sequence.current === task) setBusy(null);
        }
    }

    async function upload(file: File) {
        const task = reset();
        setBusy("qr");
        try {
            const link = await readRecipientQr(file);
            if (sequence.current !== task) return;
            setQrLink(link);
            onFriendLink?.(link);
            if (!atDelivery && checkAvailable) await verify(link, task);
        } catch (error) {
            if (sequence.current !== task) return;
            setError(error instanceof Error ? error.message : "อ่าน QR ไม่สำเร็จ");
        } finally {
            if (sequence.current === task) setBusy(null);
        }
    }

    return (
        <fieldset disabled={disabled || !ready} aria-labelledby="line-recipient" className="@container/recipient min-w-0 space-y-3">
            <div role="group" aria-label="ประเภทการซื้อ" className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-card p-1">
                {(["self", "gift"] as const).map((option) => (
                    <Button key={option} type="button" size="sm" variant={mode === option ? "default" : "ghost"}
                        className="h-11 min-w-0 rounded-xl px-2 whitespace-normal"
                        aria-pressed={mode === option} onClick={() => { if (mode !== option) { reset(); setMode(option); } }}>
                        {option === "self" ? <UserRound aria-hidden="true" /> : <Gift aria-hidden="true" />}
                        {option === "self" ? "ซื้อให้ตัวเอง" : "ส่งเป็นของขวัญ"}
                    </Button>
                ))}
            </div>
            <div className="space-y-4 rounded-2xl border border-border bg-card p-4 @md/recipient:p-5">
                <h3 className="flex items-center gap-2 text-lg font-semibold" id="line-recipient"><UserRound aria-hidden="true" className="size-5 text-primary" />ส่งให้ใคร?</h3>
                <div role="group" aria-label="วิธีระบุผู้รับ" className="grid grid-cols-2 gap-2">
                    {methods.map(({ key, label, Icon }) => (
                        <Button key={key} type="button" variant={method === key ? "soft" : "outline"}
                            className="min-h-12 min-w-0 rounded-xl px-2 text-sm whitespace-normal aria-pressed:border aria-pressed:border-primary"
                            aria-pressed={method === key} aria-controls="line-recipient-method" onClick={() => selectMethod(key)}>
                            <Icon aria-hidden="true" />{label}
                        </Button>
                    ))}
                </div>
                <div id="line-recipient-method" className="space-y-3">
                    {method === "link" ? (
                        <div className="space-y-1.5">
                            <label htmlFor="line-friend-link" className="text-sm font-medium">วางลิงก์เพิ่มเพื่อน LINE (แชร์มาจากแอป LINE)</label>
                            <div className="flex items-center gap-2">
                                <Input id="line-friend-link" value={linkInput} onChange={(event) => reset(event.target.value)}
                                    className="min-w-0 flex-1" type="text" inputMode="url" autoComplete="off" spellCheck={false}
                                    maxLength={128} placeholder="https://line.me/ti/p/…" aria-invalid={manualLinkInvalid}
                                    aria-describedby={manualLinkInvalid ? "line-friend-link-error" : undefined} />
                                <Button type="button" variant="soft" onClick={() => void pasteLink()}><Clipboard aria-hidden="true" />วาง</Button>
                            </div>
                            {manualLinkInvalid && <p id="line-friend-link-error" className="text-sm text-destructive">กรุณาใช้ลิงก์เพิ่มเพื่อนที่แชร์จากแอป LINE</p>}
                            {!atDelivery && checkAvailable && manualLink && !verified && !busy && (
                                <Button type="button" size="sm" variant="outline" onClick={() => void verify(manualLink, ++sequence.current)}>
                                    ตรวจสอบผู้รับ
                                </Button>
                            )}
                        </div>
                    ) : (
                        <>
                            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-primary/60 bg-primary/5 px-4 py-7 text-center text-primary focus-within:outline-2 focus-within:outline-ring">
                                <QrCode aria-hidden="true" className="size-8" />
                                <span className="font-semibold">เลือกรูป QR เพิ่มเพื่อน LINE {mode === "self" ? "ของคุณ" : "ของผู้รับ"}</span>
                                <span className="text-xs text-muted-foreground">PNG, JPG หรือ WebP ขนาดไม่เกิน 12 MB</span>
                                <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp"
                                    onChange={(event) => {
                                        const file = event.target.files?.[0];
                                        event.target.value = "";
                                        if (file) void upload(file);
                                    }} />
                            </label>
                            <div className="space-y-2 rounded-xl border border-border bg-muted/25 p-3 text-sm">
                                <h4 className="flex items-center gap-2 font-medium"><BookOpen aria-hidden="true" className="size-4 text-primary" />วิธีบันทึกรูป QR จากแอป LINE</h4>
                                <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                                    <li>เปิดเมนูเพิ่มเพื่อน แล้วเลือกคิวอาร์โค้ด</li>
                                    <li>เปิดคิวอาร์โค้ดของฉัน แล้วกดบันทึกรูป</li>
                                    <li>กลับมาเลือกรูปที่เพิ่งบันทึก</li>
                                </ol>
                            </div>
                            {qrLink && !verified && !busy && (
                                <div className="flex flex-wrap items-center gap-2 text-sm">
                                    <p role="status" className="text-foreground">อ่านรูป QR แล้ว</p>
                                    {!atDelivery && checkAvailable && (
                                        <Button type="button" size="sm" variant="outline" onClick={() => void verify(qrLink, ++sequence.current)}>
                                            ตรวจสอบผู้รับอีกครั้ง
                                        </Button>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
                {busy && <p role="status" className="text-sm text-muted-foreground">{busy === "qr" ? "กำลังอ่านรูป QR…" : "กำลังตรวจสอบชื่อผู้รับ…"}</p>}
                {error && <p id="line-recipient-error" role="alert" className="text-sm text-destructive">{error}</p>}
                {atDelivery && (
                    <p className="rounded-xl border border-border bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">
                        {signedIn ? "ใช้ลิงก์หรือรูป QR ของผู้รับ ระบบจะตรวจผู้รับตอนส่ง หากยืนยันว่าจัดส่งไม่ได้ ร้านจะคืนเงินเข้ากระเป๋า" : "เข้าสู่ระบบเพื่อชำระจากกระเป๋า"}
                    </p>
                )}
                {!atDelivery && !signedIn && (
                    <p role="status" className="rounded-xl border border-border bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">
                        เข้าสู่ระบบก่อนตรวจชื่อผู้รับและชำระเงิน
                    </p>
                )}
                {verified && (
                    <div role="status" className="flex items-center gap-3 rounded-xl border border-success/40 bg-success/10 p-3">
                        {verified.picture_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={verified.picture_url} alt="" width={40} height={40} referrerPolicy="no-referrer" className="size-10 rounded-full object-cover" />
                        ) : <UserRound className="size-6 shrink-0" aria-hidden="true" />}
                        <div className="min-w-0">
                            <p className="break-words font-semibold">{verified.display_name}</p>
                            <p className="text-sm text-muted-foreground">ผู้รับสามารถรับของขวัญนี้ได้</p>
                        </div>
                        <CheckCircle2 className="ml-auto size-5 shrink-0 text-success" aria-hidden="true" />
                    </div>
                )}
            </div>
        </fieldset>
    );
}
