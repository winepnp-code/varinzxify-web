import { chromium, expect, test, type BrowserContext } from "@playwright/test";
import { stringFromBase64URL, stringToBase64URL } from "@supabase/ssr";

import { signUp, uniq } from "./helpers";

async function authExpiries(context: BrowserContext) {
    return (await context.cookies())
        .filter(({ name }) => /^sb-.*-auth-token(?:\.\d+)?$/.test(name))
        .map(({ expires }) => expires);
}

async function checkLifetime(context: BrowserContext, remember: boolean) {
    const expiries = await authExpiries(context);
    expect(expiries.length).toBeGreaterThan(0);
    for (const expiry of expiries) {
        if (remember) expect(expiry).toBeGreaterThan(Date.now() / 1000);
        else expect(expiry).toBe(-1);
    }
}

// เลื่อนเวลาหมดอายุในข้อมูลจำลองเพื่อให้ proxy ต่ออายุจริง โดยไม่แก้ JWT
async function expireLocalSession(context: BrowserContext) {
    const cookie = (await context.cookies()).find(({ name }) => name === "sb-localhost-auth-token");
    if (!cookie?.value.startsWith("base64-")) throw new Error("ไม่พบคุกกี้ของ Supabase จำลอง");
    const session = JSON.parse(stringFromBase64URL(cookie.value.slice(7)));
    session.expires_at = Math.floor(Date.now() / 1000) - 1;
    await context.addCookies([{ ...cookie, value: `base64-${stringToBase64URL(JSON.stringify(session))}` }]);
}

// ปิด Chromium แล้วเปิดโปรไฟล์เดิมจริง เพราะการคัดลอก storageState จะพาคุกกี้ชั่วคราวกลับมาด้วย

for (const remember of [true, false]) {
    test(`อีเมล · ${remember ? "จำการเข้าสู่ระบบ" : "ใช้เฉพาะรอบนี้"}`, async ({ request, baseURL }, info) => {
        const username = `r_${uniq()}`;
        const email = `${username}@e2e.local`;
        const password = "E2eRemember8";
        await signUp(request, email, password, username);
        const launch = () =>
            chromium.launchPersistentContext(info.outputPath("profile"), {
                channel: "chromium",
                baseURL,
                locale: "th-TH",
            });
        let context = await launch();
        try {
            const login = await context.newPage();
            await login.goto("/login");
            const checkbox = login.getByRole("checkbox", { name: "ให้ฉันอยู่ในระบบต่อบนอุปกรณ์นี้" });
            await expect(checkbox).toBeChecked();
            await checkbox.setChecked(remember);
            await login.getByLabel("อีเมลหรือชื่อผู้ใช้").fill(email);
            await login.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
            await login.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
            await expect(login).toHaveURL(/\/account$/);
            await checkLifetime(context, remember);
            await login.goto("about:blank");
            await expireLocalSession(context);
            const refreshed = await login.goto("/account");
            expect((await refreshed?.headerValues("set-cookie"))?.some((c) => c.startsWith("sb-"))).toBe(true);
            await expect(login.locator("aside").getByText(email)).toBeVisible();
            await checkLifetime(context, remember);

            await context.close();
            context = await launch();
            const reopened = await context.newPage();
            await reopened.goto("/account");
            if (remember) {
                await expect(reopened.locator("aside").getByText(email)).toBeVisible();
                await reopened.getByRole("button", { name: "ออกจากระบบ" }).click();
                await expect(reopened).toHaveURL(/\/$/);
                await reopened.goto("/account");
            }
            await expect(reopened).toHaveURL(/\/login\?next=/);
            expect(await authExpiries(context)).toHaveLength(0);
        } finally {
            await context.close();
        }
    });
}
