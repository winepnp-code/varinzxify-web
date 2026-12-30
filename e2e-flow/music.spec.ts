import { expect, test, type Page } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, hideAnnouncement, loginUi } from "./helpers";

// เพลงของร้าน (components/music/instrument-dock.tsx): ไม่ใช้ YouTube · เล่นเอง/เริ่มตอนแตะจอ · พับแล้วเพลงไม่ดับ
type Music = Record<string, unknown>;

/** ตัว <audio> ของกล่องเพลงไม่ได้อยู่ใน DOM → ดักตอนสร้างไว้ใน window.__audio */
async function spyAudio(page: Page, canAutoplay = false) {
    await page.addInitScript((allowed) => {
        // Playwright นับทุกคำสั่งเป็นการแตะจอ เบราว์เซอร์จึงไม่เคยห้ามเสียง → จำลองกฎจริง: ห้ามจนกว่าจะมีการคลิก
        let tapped = allowed;
        window.addEventListener("pointerdown", () => (tapped = true), true);
        const nativePlay = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
            return tapped ? nativePlay.call(this) : Promise.reject(new DOMException("blocked", "NotAllowedError"));
        };
        const Native = window.Audio;
        const list: HTMLAudioElement[] = [];
        Object.assign(window, { __audio: list });
        window.Audio = function (src?: string) {
            const a = new Native(src);
            list.push(a);
            return a;
        } as unknown as typeof Audio;
    }, canAutoplay);
}
const playing = (page: Page) =>
    page.evaluate(() => {
        const a = (window as unknown as { __audio: HTMLAudioElement[] }).__audio.find((x) => x.src.includes("/music/"));
        return a ? { on: !a.paused, time: a.currentTime, src: new URL(a.src).pathname } : null;
    });
const box = (page: Page) => page.getByRole("region", { name: "กล่องเพลงประจำร้าน" });
const BASE = {
    enabled: true,
    source: "file",
    autoplay: true,
    pages: "all",
    instrument: "fox",
    panel: "cute",
    position: "bottom-left",
    shuffle: false,
    loop: true,
    songs: [
        { src: "builtin:fox-walk", title: "" },
        { src: "builtin:cozy-cafe", title: "" },
    ],
};

let restore: () => Promise<void> = async () => {};
test.beforeEach(async ({ page, request }) => {
    const token = await adminToken(request);
    const music = await api<Music>(request, token, "GET", "/admin/settings/music");
    restore = async () => void (await api(request, token, "PUT", "/admin/settings/music", music));
    await api(request, token, "PUT", "/admin/settings/music", { ...music, ...BASE });
    await hideAnnouncement(page, request, token);
    await spyAudio(page);
});
test.afterEach(() => restore());

test("แตะจอครั้งแรกเพลงเริ่ม พับ/เปลี่ยนหน้า/ซ่อนปุ่มลอยแล้วไม่ดับ และไม่โหลด YouTube", async ({ page }) => {
    const youtube: string[] = [];
    page.on("request", (r) => /youtube|ytimg/.test(r.url()) && youtube.push(r.url()));
    await page.goto("/");
    await expect(box(page)).toBeVisible();
    await expect(page.getByText("แตะจอ เปิดเพลง ♪")).toBeVisible();

    await page.locator("#main").click({ position: { x: 5, y: 5 } });
    await expect(box(page)).toHaveAttribute("data-playing", "true");
    await expect(page.getByText("แตะจอ เปิดเพลง ♪")).toHaveCount(0);
    expect((await playing(page))?.src).toBe("/music/fox-walk.mp3");

    // พับเก็บ → เพลงเดินต่อ
    await page.getByRole("button", { name: /พับเก็บกล่องเพลง/ }).click();
    const t1 = (await playing(page))!.time;
    await expect.poll(async () => (await playing(page))!.time).toBeGreaterThan(t1 + 0.5);

    // เปลี่ยนหน้าในร้าน → เพลงเดิมเล่นต่อ ไม่เริ่มใหม่
    await page.locator('a[href="/products"]:visible').first().click();
    await expect(page).toHaveURL(/\/products/);
    const t2 = await playing(page);
    expect(t2!.on).toBe(true);
    expect(t2!.time).toBeGreaterThan(t1);

    // ซ่อนปุ่มลอยทั้งหมด → เพลงยังเล่น
    await page.getByRole("button", { name: "ซ่อนปุ่มลอย" }).click();
    await expect(box(page)).toBeHidden();
    expect((await playing(page))!.on).toBe(true);
    expect(youtube).toEqual([]);
});

test("เบราว์เซอร์ที่ยอมให้เล่นเอง → เพลงดังทันทีโดยไม่ต้องแตะ", async ({ context }) => {
    const page = await context.newPage();
    await spyAudio(page, true);
    await page.goto("/");
    await expect(box(page)).toHaveAttribute("data-playing", "true");
    await expect(page.getByText("แตะจอ เปิดเพลง ♪")).toHaveCount(0);
});

test("เพลงถัดไป จบเพลงแล้วเล่นต่อ และกดหยุดจำแค่รอบนี้", async ({ page, context }) => {
    await page.goto("/");
    await expect(box(page)).toBeVisible();
    await box(page).getByRole("button", { name: /เปิดกล่องเพลง/ }).click(); // แตะที่จิ้งจอก = เริ่มเล่นด้วย
    await expect(box(page)).toHaveAttribute("data-playing", "true");
    await page.getByRole("button", { name: "เพลงถัดไป" }).click();
    await expect.poll(async () => (await playing(page))?.src).toBe("/music/cozy-cafe.mp3");
    await expect(page.getByText("คาเฟ่ยามบ่าย")).toBeVisible();

    // เลื่อนไปท้ายเพลงสุดท้าย → วนกลับเพลงแรกเอง
    await expect.poll(async () => (await playing(page))?.time ?? 0).toBeGreaterThan(0);
    await page.evaluate(() => {
        const a = (window as unknown as { __audio: HTMLAudioElement[] }).__audio.find((x) => x.src.includes("/music/"))!;
        a.currentTime = a.duration - 0.4;
    });
    await expect.poll(async () => (await playing(page))?.src).toBe("/music/fox-walk.mp3");
    await expect.poll(async () => (await playing(page))?.on).toBe(true);

    // ลูกค้ากดหยุด → รีโหลดแล้วไม่เล่นเอง
    await page.getByRole("button", { name: "พักเพลง" }).click();
    await page.reload();
    await expect(box(page)).toBeVisible();
    await page.locator("#main").click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(500);
    await expect(box(page)).toHaveAttribute("data-playing", "false");

    // เปิดเว็บใหม่ (แท็บใหม่) → เล่นอีกครั้ง
    const again = await context.newPage();
    await spyAudio(again);
    await again.goto("/");
    await expect(box(again)).toBeVisible();
    await again.locator("#main").click({ position: { x: 5, y: 5 } });
    await expect(box(again)).toHaveAttribute("data-playing", "true");
});

test("หลังบ้านอัปโหลดเพลงแล้วหน้าร้านเล่นไฟล์นั้น", async ({ page }) => {
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin");
    await page.goto("/admin/settings/music");
    // แก้ชื่อเพลงก่อน = รอให้หน้าพร้อมรับคำสั่ง แล้วค่อยเลือกไฟล์
    const save = page.getByRole("button", { name: "บันทึก", exact: true });
    await expect(async () => {
        await page.getByLabel("ชื่อเพลงที่ 1").fill(`เพลง ${Date.now()}`);
        await expect(save).toBeEnabled({ timeout: 500 });
    }).toPass();
    await page.getByLabel("เลือกไฟล์เพลง").setInputFiles("public/music/star-dream.mp3");
    await expect(page.getByLabel("ชื่อเพลงที่ 3")).toHaveValue("star-dream");
    await page.getByRole("button", { name: /^เอา เพลง / }).click();
    await page.getByRole("button", { name: /^เอา คาเฟ่ยามบ่าย/ }).click();
    await save.click();
    await expect(page.getByRole("button", { name: "บันทึกแล้ว" })).toBeVisible();

    await page.goto("/");
    await expect(box(page)).toBeVisible();
    await page.locator("#main").click({ position: { x: 5, y: 5 } });
    await expect(box(page)).toHaveAttribute("data-playing", "true");
    const src = await page.evaluate(
        () => (window as unknown as { __audio: HTMLAudioElement[] }).__audio.find((a) => !a.paused)?.src,
    );
    expect(src).toMatch(/\/store-music\/songs\/[0-9a-f-]{36}\.mp3$/);
});
