import { expect, test } from "@playwright/test";

import { uniq } from "./helpers";

// แทนเฉพาะสคริปต์ Cloudflare เพื่อทดสอบวงจร token โดยไม่ส่งข้อมูลออกนอกเครื่อง
test.beforeEach(async ({ page }) => {
    await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js*", (route) =>
        route.fulfill({
            contentType: "application/javascript",
            body: `window.turnstile = {
                render(container, options) {
                    if (options.sitekey !== "mock-sitekey") throw Error("Unexpected sitekey");
                    for (const [name, handler] of Object.entries({
                        solve: () => options.callback("test-" + options.action),
                        expire: options["expired-callback"],
                        fail: options["error-callback"]
                    })) {
                        const button = document.createElement("button");
                        button.type = "button";
                        button.textContent = name;
                        button.onclick = handler;
                        container.append(button);
                    }
                    return "fixture";
                },
                remove() {}
            }`,
        }),
    );
});

// login ส่ง token ให้ Supabase ตรวจ · สมัครและลืมรหัสผ่านส่งผ่าน server action ให้ API ตรวจ
// (users/auth-email.ts → verifyTurnstile ใน login-turnstile.ts · ชุดนี้ไม่ตั้ง TURNSTILE_SECRET_KEY API จึงปล่อยผ่าน
//  กรณี token ไม่ผ่านทดสอบที่ varinzxify-api/src/modules/users/login-turnstile.spec.ts)
for (const [path, endpoint, action] of [
    ["login", "token", "login"],
    ["register", null, "register"],
    ["forgot-password", null, "recover"],
] as const) {
    test(`/${path} รอ token ใหม่เมื่อหมดอายุและส่งไปให้ ${endpoint ? "Supabase" : "API"} ตรวจ`, async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        if (endpoint)
            await page.route(`**/local-supabase/auth/v1/${endpoint}*`, (route) =>
                route.fulfill({ status: 400, json: { code: 400, error_code: "captcha_failed", msg: "captcha failed" } }),
            );
        const response = await page.goto("/" + path);
        expect(response?.headers()["content-security-policy"]).toContain("https://challenges.cloudflare.com");
        const submit = page.locator('form button[type="submit"]');
        await expect(submit).toBeDisabled();
        await page.getByText("solve", { exact: true }).click();
        await expect(submit).toBeEnabled();
        await page.getByText("expire", { exact: true }).click();
        await expect(submit).toBeDisabled();
        await page.getByText("fail", { exact: true }).click();
        await page.getByRole("button", { name: "ลองอีกครั้ง", exact: true }).click();
        await page.getByText("solve", { exact: true }).click();
        await page.locator(path === "login" ? "#identifier" : "#email").fill("fixture@example.test");
        if (path !== "forgot-password") await page.locator("#password").fill("examplePass123");
        if (path === "register") {
            await page.locator("#username").fill("cf" + uniq());
            await page.locator("#confirm").fill("examplePass123");
            await page.locator('input[name="accept"]').check();
        }
        if (!endpoint) {
            // server action ต้องมี token ของ action นี้ติดไปด้วย แล้วหน้าเดินต่อจนส่งอีเมลสำเร็จ
            const sent = page.waitForRequest(
                (r) => Boolean(r.headers()["next-action"]) && !!r.postData()?.includes("test-" + action),
            );
            await submit.click();
            await sent;
            await expect(page.getByText(path === "register" ? "ตรวจสอบอีเมลของคุณ" : "ส่งลิงก์แล้ว")).toBeVisible();
            return;
        }
        const request = page.waitForRequest((r) => r.method() === "POST" && r.url().includes("/auth/v1/" + endpoint));
        await submit.click();
        expect((await request).postDataJSON().gotrue_meta_security.captcha_token).toBe("test-" + action);
        await expect(page.getByText("กรุณายืนยันว่าคุณไม่ใช่บอตอีกครั้ง")).toBeVisible();
        await expect(submit).toBeDisabled();
        await page.getByText("solve", { exact: true }).click();
        await expect(submit).toBeEnabled();
    });
}

test("ชื่อผู้ใช้ส่ง token ผ่าน server action และขอใหม่เมื่อเข้าสู่ระบบไม่สำเร็จ", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#identifier").fill("cf" + uniq());
    await page.locator("#password").fill("fixturePass123");
    await page.getByText("solve", { exact: true }).click();
    const action = page.waitForRequest(
        (r) => Boolean(r.headers()["next-action"]) && !!r.postData()?.includes("test-login"),
    );
    const submit = page.locator('form button[type="submit"]');
    await submit.click();
    await action;
    // ไม่มี Redis ใช้ตัวนับในฐานข้อมูลแทน (rate-limit.guard.ts) → ชื่อสุ่มนี้ไม่มีบัญชี จึงได้ข้อความกลาง
    await expect(page.getByText("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง")).toBeVisible();
    await expect(submit).toBeDisabled();
    await page.getByText("solve", { exact: true }).click();
    await expect(submit).toBeEnabled();
});
