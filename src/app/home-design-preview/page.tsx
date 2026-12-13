import type { Metadata } from "next";

import HomeContent from "@/components/features/home/home-content";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { requireStaff } from "@/lib/auth";
import { getSections, getSettings } from "@/lib/data";
import { parseHomeDesign } from "@/lib/home-design";
import { settingPermission } from "@/lib/validators/access";
import type { HomeDesign } from "@/lib/validators/home-design";

import PreviewSurface from "./preview-surface";

export const metadata: Metadata = { title: "ตัวอย่างหน้าแรก", robots: { index: false, follow: false } };

export default async function HomeDesignPreview({
    searchParams,
}: {
    searchParams: Promise<{ design?: string | string[] }>;
}) {
    await requireStaff(settingPermission("home_design"));
    const [{ design }, settings, sections] = await Promise.all([searchParams, getSettings(), getSections()]);
    let previewDesign: HomeDesign | undefined;
    if (typeof design === "string" && design.length <= 600) {
        try {
            previewDesign = parseHomeDesign(JSON.parse(design));
        } catch {
            previewDesign = undefined;
        }
    }
    const enabled = (key: string) => sections.find((section) => section.key === key)?.enabled !== false;

    return (
        <PreviewSurface>
            {enabled("header") && (
                <div inert>
                    <SiteHeader cart={{ count: 0, subtotal: 0, lines: [] }} />
                </div>
            )}
            <main id="main">
                <HomeContent settings={settings} sections={sections} design={previewDesign} />
            </main>
            {enabled("contact_footer") && <SiteFooter />}
        </PreviewSurface>
    );
}
