"use client";

import { BadgeCheck, Download, FileBadge, FileDown, Hourglass, PenLine } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { fontFiles, setFontHolder } from "@/app/actions/shop";
import { Button, buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { confirm, toast } from "@/components/ui/overlay";
import { publicEnv } from "@/lib/env";
import { DEFAULT_SAMPLE } from "@/lib/fonts";
import { mediaZip } from "@/lib/media-zip";
import { cn } from "@/lib/utils";
import type { MyFontLicense } from "@api/modules/fonts";

import { FontUpgrade } from "./font-upgrade";
import { useFontFace } from "./use-font-face";

/**
 * คลังฟอนต์ของฉัน (/account/fonts): 1 การ์ด = 1 ใบอนุญาต
 *   ปุ่มหลัก "ดาวน์โหลดฟอนต์ + ใบอนุญาต (.zip)" = ไฟล์ฟอนต์ + PDF ใน zip เดียว (DownloadBoth → API /fonts/licenses/:id/files)
 *   ปุ่มรองโหลดทีละไฟล์ → route app/(main)/account/fonts/[id]/(download|certificate) → API modules/fonts
 *   ตั้งชื่อผู้ถือสิทธิ์ได้ครั้งเดียว (app/actions/shop.ts setFontHolder)
 *   อัปเกรดสิทธิ์จ่ายแค่ส่วนต่าง (font-upgrade.tsx)
 */
const STATUS = {
    active: { label: "ใช้งานได้", className: "bg-pastel-mint text-success" },
    upgraded: { label: "อัปเกรดแล้ว", className: "bg-pastel-peach text-warning" },
    revoked: { label: "ถูกเพิกถอน", className: "bg-destructive/10 text-destructive" },
} as const;

const thaiDate = (iso: string) =>
    new Date(iso).toLocaleDateString("th-TH", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Bangkok",
    });

export function MyFonts({ licenses }: { licenses: MyFontLicense[] }) {
    return (
        <ul className="flex flex-col gap-4">
            {licenses.map((l) => (
                <LicenseCard key={l.id} license={l} />
            ))}
        </ul>
    );
}

function LicenseCard({ license: l }: { license: MyFontLicense }) {
    const ref = useRef<HTMLLIElement>(null);
    const family = useFontFace(l.font.preview_path, ref);
    const status = STATUS[l.status];
    const usable = l.status === "active";
    const verifyUrl = `${publicEnv.NEXT_PUBLIC_SITE_URL}/fonts/verify/${l.verify_token}`;

    return (
        // id = ให้หน้าออเดอร์ลิงก์มาที่ใบนี้ได้ตรงๆ (/account/fonts#license-<id>)
        <li ref={ref} id={`license-${l.id}`} className="scroll-mt-24 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <p
                        className={cn("truncate text-3xl", !family && l.font.preview_path && "opacity-40")}
                        style={family ? { fontFamily: `"${family}"` } : undefined}
                    >
                        {DEFAULT_SAMPLE}
                    </p>
                    <p className="font-semibold">
                        {l.font.slug ? (
                            <Link href={`/fonts/${l.font.slug}`} className="hover:underline">
                                {l.font.name}
                            </Link>
                        ) : (
                            l.font.name
                        )}
                        {l.bundle && (
                            <span className="ms-2 text-sm font-normal text-muted-foreground">
                                จากชุด {l.bundle.name}
                            </span>
                        )}
                    </p>
                </div>
                <span className={cn("rounded-full px-3 py-1 text-xs font-medium", status.className)}>
                    {status.label}
                </span>
            </div>

            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-3 sm:block">
                    <dt className="text-muted-foreground">เลขที่ใบอนุญาต</dt>
                    <dd className="font-mono font-semibold">{l.license_no}</dd>
                </div>
                <div className="flex justify-between gap-3 sm:block">
                    <dt className="text-muted-foreground">ประเภทสิทธิ์</dt>
                    <dd className="font-semibold">{l.tier.name}</dd>
                </div>
                <div className="flex justify-between gap-3 sm:block">
                    <dt className="text-muted-foreground">ออกให้เมื่อ</dt>
                    <dd>{thaiDate(l.issued_at)}</dd>
                </div>
                <div className="flex justify-between gap-3 sm:block">
                    <dt className="text-muted-foreground">โหลดไปแล้ว</dt>
                    <dd>{l.download_count} ครั้ง</dd>
                </div>
            </dl>

            {l.status === "revoked" && l.revoke_reason && (
                <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">เหตุผล: {l.revoke_reason}</p>
            )}

            {l.status === "upgraded" && l.upgraded_to_no && (
                <p className="rounded-xl bg-pastel-peach p-3 text-sm">
                    อัปเกรดเป็นใบ <b className="font-mono">{l.upgraded_to_no}</b> แล้ว · ใช้ใบใหม่แทนใบนี้
                </p>
            )}

            {usable && <HolderName license={l} />}

            <div className="flex flex-wrap gap-2">
                {usable && l.font.has_file ? (
                    <>
                        <DownloadBoth license={l} />
                        {/* โหลดทีละไฟล์: ผ่าน route ของเว็บ → ได้ลิงก์ 5 นาทีใหม่ทุกครั้ง (ไม่ใช้ <Link> เพราะเป็นไฟล์ ไม่ใช่หน้า) */}
                        <a
                            href={`/account/fonts/${l.id}/download`}
                            className={buttonVariants({ size: "sm", variant: "outline" })}
                        >
                            <Download aria-hidden="true" />
                            ไฟล์ฟอนต์
                        </a>
                    </>
                ) : usable ? (
                    <span className="inline-flex h-9 items-center gap-2 rounded-full bg-muted px-4 text-sm text-muted-foreground">
                        <Hourglass className="size-4" aria-hidden="true" />
                        ร้านกำลังเตรียมไฟล์ จะแจ้งเตือนเมื่อพร้อม
                    </span>
                ) : null}
                {l.status !== "revoked" && (
                    <a
                        href={`/account/fonts/${l.id}/certificate`}
                        className={buttonVariants({ size: "sm", variant: "outline" })}
                    >
                        <FileBadge aria-hidden="true" />
                        ใบอนุญาต (PDF)
                    </a>
                )}
                <Link
                    href={`/fonts/verify/${l.verify_token}`}
                    className={buttonVariants({ size: "sm", variant: "ghost" })}
                    target="_blank"
                >
                    <BadgeCheck aria-hidden="true" />
                    หน้าตรวจสอบ
                </Link>
                {usable && <FontUpgrade license={l} />}
                <CopyButton text={verifyUrl} label="คัดลอกลิงก์ตรวจสอบ" done="คัดลอกลิงก์ตรวจสอบแล้ว" />
            </div>
        </li>
    );
}

/** กดลิงก์ให้เบราว์เซอร์โหลดไฟล์ (href = blob หรือลิงก์ Supabase ที่ตั้งเป็นไฟล์ดาวน์โหลดไว้แล้ว) */
function clickDownload(href: string, filename?: string) {
    const a = document.createElement("a");
    a.href = href;
    a.rel = "noopener";
    if (filename) a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

async function fetchBytes(url: string) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    return res.arrayBuffer();
}

/**
 * ปุ่มเดียวได้ไฟล์ฟอนต์ + ใบอนุญาต PDF รวมเป็น .zip ไฟล์เดียว (เบราว์เซอร์ไม่ถามเรื่องโหลดหลายไฟล์)
 *   ขอลิงก์ 5 นาทีทั้ง 2 ไฟล์ (action fontFiles → API /fonts/licenses/:id/files) → ดึงมา → รวมด้วย lib/media-zip.ts → บันทึก
 *   ดึงไม่ได้ (เช่น เน็ตหลุดกลางทาง) = กดลิงก์ตรงทีละไฟล์แทน
 */
function DownloadBoth({ license: l }: { license: MyFontLicense }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    function run() {
        start(async () => {
            const res = await fontFiles(l.id);
            if (!res.ok) return void toast.result(res, "");
            const { font, certificate } = res.data;
            const zipName = `${font.filename.replace(/\.[^.]+$/, "")}-${l.license_no}.zip`;
            try {
                const [fontBytes, pdfBytes] = await Promise.all([fetchBytes(font.url), fetchBytes(certificate.url)]);
                const href = URL.createObjectURL(
                    mediaZip([
                        { name: font.filename, data: fontBytes },
                        { name: certificate.filename, data: pdfBytes },
                    ]),
                );
                clickDownload(href, zipName);
                setTimeout(() => URL.revokeObjectURL(href), 60_000);
                toast.success("ดาวน์โหลดฟอนต์ + ใบอนุญาตแล้ว", { description: `${zipName} (มี ${font.filename} และ ${certificate.filename})` });
            } catch {
                clickDownload(font.url);
                await new Promise((r) => setTimeout(r, 500)); // เว้นจังหวะให้เบราว์เซอร์ยอมโหลดไฟล์ที่ 2
                clickDownload(certificate.url);
                toast.info("กำลังโหลดแยก 2 ไฟล์", { description: "ถ้าไม่ได้ไฟล์ PDF กดปุ่ม “ใบอนุญาต (PDF)” แยกได้" });
            }
            router.refresh(); // อัปเดตจำนวนครั้งที่โหลด
        });
    }
    return (
        <Button size="sm" variant="dark" onClick={run} loading={pending}>
            <FileDown aria-hidden="true" />
            ดาวน์โหลดฟอนต์ + ใบอนุญาต (.zip)
        </Button>
    );
}

/** ชื่อบนใบรับรอง: ยังไม่ตั้ง = ฟอร์ม (ตั้งได้ครั้งเดียว) · ตั้งแล้ว = แสดงอย่างเดียว */
function HolderName({ license: l }: { license: MyFontLicense }) {
    const router = useRouter();
    const [name, setName] = useState("");
    const [pending, start] = useTransition();
    if (l.holder_locked)
        return (
            <p className="text-sm">
                <span className="text-muted-foreground">ผู้ถือสิทธิ์บนใบรับรอง:</span> <b>{l.holder_name}</b>
            </p>
        );
    async function save() {
        const value = name.trim();
        if (value.length < 2) return void toast.error("กรอกชื่อบุคคลหรือบริษัทอย่างน้อย 2 ตัวอักษร");
        const ok = await confirm({
            title: `ใช้ชื่อ “${value}” บนใบรับรอง?`,
            description: "ตั้งได้ครั้งเดียว หลังบันทึกแล้วแก้เองไม่ได้ (ติดต่อร้านหากต้องการแก้) · ใบสิทธิ์บริษัทควรใช้ชื่อนิติบุคคล",
            confirmText: "บันทึกชื่อ",
        });
        if (!ok) return;
        start(async () => {
            const res = await setFontHolder(l.id, value);
            toast.result(res, "บันทึกชื่อผู้ถือสิทธิ์แล้ว");
            if (res.ok) router.refresh();
        });
    }
    return (
        <div className="space-y-2 rounded-2xl bg-muted/60 p-4">
            <label htmlFor={`holder-${l.id}`} className="flex items-center gap-2 text-sm font-semibold">
                <PenLine className="size-4" aria-hidden="true" />
                ชื่อผู้ถือสิทธิ์บนใบรับรอง (บุคคล/บริษัท)
            </label>
            <div className="flex flex-wrap gap-2">
                <input
                    id={`holder-${l.id}`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={120}
                    placeholder="เช่น บริษัท ตัวอย่าง จำกัด"
                    className="h-9 min-w-0 flex-1 rounded-full border border-input bg-card px-4 text-base outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 md:text-sm"
                />
                <Button size="sm" onClick={save} loading={pending}>
                    บันทึก
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">ยังไม่ตั้ง = ใช้ชื่อในโปรไฟล์ของคุณ</p>
        </div>
    );
}
