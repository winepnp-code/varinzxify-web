"use client";

import { useSitePath } from "@/lib/use-site-path";
import { BookOpen, MapPin } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { buttonVariants } from "@/components/ui/button";
import GuideBlocks from "@/components/features/help/guide-blocks";
import { Sheet, SheetClose } from "@/components/ui/overlay";
import { guideForPage } from "@/content/guides";

import { PreviewPlacement } from "./admin-preview";
import { adminDestination } from "./preview-destinations";

const desktopQuery = "(min-width: 64rem)";
const isDesktop = () => window.matchMedia(desktopQuery).matches;
const desktopSnapshot = () => true;
const mobileSnapshot = () => false;
const iconButton =
    "inline-grid size-11 shrink-0 place-items-center rounded-full text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring";

function subscribeToViewport(notify: () => void) {
    const query = window.matchMedia(desktopQuery);
    query.addEventListener("change", notify);
    return () => query.removeEventListener("change", notify);
}

/** ไอคอนคู่มือในหัวเมนูหลังบ้าน → Sheet "วิธีใช้หน้านี้" · เนื้อหาจาก src/content/guides (guideForPage) */
export default function AdminPageGuide({ side }: { side: "right" | "bottom" }) {
    const path = useSitePath();
    // ปิด Sheet ก่อนเริ่ม "พาไปดู" ไม่ให้แผงบังปุ่มที่ไฮไลต์
    const [open, setOpen] = useState(false);
    // เปลี่ยนหน้า (กดลิงก์ในแผง/ย้อนกลับ) → ปิดแผง ไม่ให้ค้างทับหน้าใหม่
    const [openedOn, setOpenedOn] = useState(path);
    if (openedOn !== path) {
        setOpenedOn(path);
        setOpen(false);
    }
    const desktop = useSyncExternalStore(
        subscribeToViewport,
        isDesktop,
        side === "right" ? desktopSnapshot : mobileSnapshot,
    );
    if (!path || desktop !== (side === "right")) return null;

    const ownPreview = path.startsWith("/admin/settings/") || path.startsWith("/admin/r/");
    const guide = guideForPage(path);
    const destination = ownPreview ? undefined : adminDestination(path);
    const icon = <BookOpen className="size-5" aria-hidden="true" />;
    if (!guide && !destination)
        return (
            <Link href="/admin/help" aria-label="คู่มือการใช้งาน" title="คู่มือการใช้งาน" className={iconButton}>
                {icon}
            </Link>
        );

    return (
        <Sheet
            key={path}
            side={side}
            title="วิธีใช้หน้านี้"
            open={open}
            onOpenChange={setOpen}
            trigger={
                <button type="button" aria-label="วิธีใช้หน้านี้" title="วิธีใช้หน้านี้" className={iconButton}>
                    {icon}
                </button>
            }
            footer={
                <SheetClose asChild>
                    <Link
                        href={guide && guide.slug !== "resource-editor" ? `/admin/help/${guide.slug}` : "/admin/help"}
                        className={buttonVariants({ variant: "outline", className: "w-full" })}
                    >
                        {guide && guide.slug !== "resource-editor" ? "อ่านฉบับเต็ม" : "ดูคู่มือทั้งหมด"}
                    </Link>
                </SheetClose>
            }
        >
            <div className="space-y-4 text-sm">
                {guide && <p className="font-medium">{guide.title}</p>}
                {guide && (
                    <GuideBlocks title={guide.title} blocks={guide.blocks} compact onTourStart={() => setOpen(false)} />
                )}
                {destination && (
                    <div>
                        <p className="mb-2 flex items-center gap-1.5 font-medium">
                            <MapPin className="size-4 text-primary" aria-hidden="true" /> ข้อมูลในหน้านี้มีผลที่ไหน
                        </p>
                        <PreviewPlacement destinations={[destination]} />
                    </div>
                )}
            </div>
        </Sheet>
    );
}
