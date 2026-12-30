import "server-only";

import { cache } from "react";

import type { HelpCard } from "@/components/features/help/help-center";
import { type Guide, type GuideAudience, mergeGuides, searchText, visibleTo } from "@/content/guides";
import { helpApi } from "@/lib/api/endpoints";
import { channelOn, topupClosed } from "@/lib/channels";
import { getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";
import type { Permission } from "@/lib/validators/access";

/**
 * โหลดคู่มือของผู้อ่านแต่ละกลุ่ม = คู่มือในโค้ด (src/content/guides) + บทความของร้าน (API /help/articles)
 * กรองตามสิทธิ์และช่องทางที่เปิด · ใช้ที่ app/admin/help/** และ app/(main)/help/**
 * API ล่ม = แสดงคู่มือในโค้ดต่อได้ (บทความของร้านหายไปชั่วคราว)
 */
export const loadGuides = cache(async (audience: GuideAudience, permissions?: ReadonlySet<Permission>) => {
    const [settings, store] = await Promise.all([getSettings(), helpApi.published(audience).catch(() => [])]);
    const fromStore: Guide[] = store.map((a) => ({
        slug: a.slug,
        audience: a.audience,
        topic: a.topic,
        title: a.title,
        summary: a.summary,
        keywords: a.keywords,
        blocks: a.blocks,
    }));
    return mergeGuides(audience, fromStore).filter((g) =>
        visibleTo(
            g,
            (p) => (audience === "customer" ? true : !!permissions?.has(p)),
            (k) => channelOn(settings, k),
            (k) => isOn(settings.features, k),
            (only) => (only === "main" ? !settings.rental : !topupClosed(settings)),
        ),
    );
});

/** การ์ดสำหรับหน้า HelpCenter (ไม่ส่งเนื้อหาเต็มไปเบราว์เซอร์) */
export const toCards = (guides: Guide[]): HelpCard[] =>
    guides.map((g) => ({
        slug: g.slug,
        title: g.title,
        summary: g.summary,
        topic: g.topic,
        steps: g.blocks.filter((b) => b.type === "step").length,
        store: g.source === "store",
        soon: !!g.soon,
        searchText: searchText(g),
    }));
