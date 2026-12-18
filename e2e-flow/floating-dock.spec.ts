import { expect, test } from "@playwright/test";

import { adminToken, api, hideAnnouncement } from "./helpers";

// ปุ่มลอย (components/layout/floating-dock.tsx): ลูกค้ากดซ่อนได้ จำไว้หลังโหลดหน้าใหม่ และกดแสดงกลับได้
// ปุ่มลอยตอนนี้เหลือแค่กล่องเพลง (ปุ่มติดต่อย้ายไปผู้ช่วยหน้าเว็บแล้ว 9ae0cf9)
// → เปิดกล่องเพลงแบบ melody จากหลังบ้าน (ไม่ต้องมีลิงก์เพลง) แล้วทดสอบ · เดิมอยู่ที่ e2e/storefront.spec.ts (โหมดตัวอย่างเปิดเพลงไม่ได้)
test("ปุ่มลอยซ่อน/แสดงได้ จำไว้ในเครื่อง และแอดมินปิดสิทธิ์ซ่อนได้", async ({ page, request }) => {
    const token = await adminToken(request);
    const music = await api<Record<string, unknown>>(request, token, "GET", "/admin/settings/music");
    const ui = await api<Record<string, unknown>>(request, token, "GET", "/admin/settings/ui");
    try {
        // กล่องเพลงเมโลดี้ในตัว (settings.dto.ts music.source) + ให้ลูกค้ากดซ่อนปุ่มลอยได้
        await api(request, token, "PUT", "/admin/settings/music", { ...music, enabled: true, source: "melody", pages: "all" });
        await api(request, token, "PUT", "/admin/settings/ui", { ...ui, floating_desktop: true, floating_mobile: true, floating_hide: true });
        await hideAnnouncement(page, request, token);
        await page.goto("/");

        // กล่องเพลงขึ้นหลังหน้าโหลดเสร็จ (music-dock.tsx) → รอได้
        const box = page.getByRole("region", { name: "กล่องเพลงประจำร้าน" });
        await expect(box).toBeVisible();
        await page.getByRole("button", { name: "ซ่อนปุ่มลอย" }).click();
        await expect(box).toBeHidden();

        // โหลดหน้าใหม่ยังซ่อนอยู่ (localStorage vzx-floating-hidden) และมีปุ่มแสดงกลับ
        await page.reload();
        const show = page.getByRole("button", { name: "แสดงปุ่มลอย" });
        await expect(show).toBeVisible();
        await expect(box).toBeHidden();
        await show.click();
        await expect(box).toBeVisible();

        // แอดมินปิดสิทธิ์ซ่อน → ไม่มีปุ่มซ่อน และค่าที่ลูกค้าเคยซ่อนไว้ไม่มีผล
        await page.getByRole("button", { name: "ซ่อนปุ่มลอย" }).click();
        await expect(box).toBeHidden();
        await api(request, token, "PUT", "/admin/settings/ui", { ...ui, floating_desktop: true, floating_mobile: true, floating_hide: false });
        await page.reload();
        await expect(box).toBeVisible();
        await expect(page.getByRole("button", { name: /ปุ่มลอย$/ })).toHaveCount(0);
    } finally {
        await api(request, token, "PUT", "/admin/settings/music", music);
        await api(request, token, "PUT", "/admin/settings/ui", ui);
    }
});
