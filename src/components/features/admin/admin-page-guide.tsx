"use client";

import { BookOpen, Lightbulb, MapPin, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetClose } from "@/components/ui/overlay";

import { PreviewPlacement } from "./admin-preview";
import { pageGuide } from "./page-guides";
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

/** ไอคอนคู่มือในหัวเมนูหลังบ้าน เนื้อหาของแต่ละหน้าอยู่ใน page-guides.ts */
export default function AdminPageGuide({ side }: { side: "right" | "bottom" }) {
    const path = usePathname();
    const desktop = useSyncExternalStore(
        subscribeToViewport,
        isDesktop,
        side === "right" ? desktopSnapshot : mobileSnapshot,
    );
    if (!path || desktop !== (side === "right")) return null;

    const ownPreview = path.startsWith("/admin/settings/") || path.startsWith("/admin/r/");
    const guide = pageGuide(path);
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
            trigger={
                <button type="button" aria-label="วิธีใช้หน้านี้" title="วิธีใช้หน้านี้" className={iconButton}>
                    {icon}
                </button>
            }
            footer={
                <SheetClose asChild>
                    <Link href="/admin/help" className={buttonVariants({ variant: "outline", className: "w-full" })}>
                        ดูคู่มือทั้งหมด
                    </Link>
                </SheetClose>
            }
        >
            <div className="space-y-4 text-sm">
                {guide && (
                    <div>
                        <p className="mb-1 flex items-center gap-1.5 font-medium">
                            <Lightbulb className="size-4 text-primary" aria-hidden="true" /> ทำทีละขั้น
                        </p>
                        <ol className="list-decimal space-y-1 ps-5 text-muted-foreground">
                            {guide.steps.map((step) => (
                                <li key={step}>{step}</li>
                            ))}
                        </ol>
                    </div>
                )}
                {guide?.notes && (
                    <div className="rounded-xl bg-warning/10 p-3">
                        <p className="mb-1 flex items-center gap-1.5 font-medium text-warning">
                            <TriangleAlert className="size-4" aria-hidden="true" /> หมายเหตุ
                        </p>
                        <ul className="list-disc space-y-1 ps-5 text-muted-foreground">
                            {guide.notes.map((note) => (
                                <li key={note}>{note}</li>
                            ))}
                        </ul>
                    </div>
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
