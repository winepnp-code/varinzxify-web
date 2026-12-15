import { expect, test, type Page } from "@playwright/test";

import { uniq } from "./helpers";

async function fillRegistration(page: Page) {
    const username = `reg_${uniq()}`;
    const email = `${username}@e2e.local`;
    await page.goto("/register");
    await page.locator("#username").fill(username);
    await page.locator("#email").fill(email);
    await page.locator("#password").fill("E2ePass8");
    await page.locator("#confirm").fill("E2ePass8");
    await page.locator('input[name="accept"]').check();
    return { email, submit: page.getByRole("button", { name: "สมัครสมาชิก" }) };
}

test("สมัครผ่านฟอร์มกับฐานจำลอง → เข้าบัญชีลูกค้าได้", async ({ page }) => {
    const { email, submit } = await fillRegistration(page);
    await submit.click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.locator("aside").getByText(email)).toBeVisible();
});

test("สมัครด้วยอีเมลแล้วเจอข้อผิดพลาด → แสดงสาเหตุ เก็บข้อมูลไว้ และส่งซ้ำจนถึงหน้ายืนยัน", async ({ page }) => {
    const { email, submit } = await fillRegistration(page);
    const signup = "**/local-supabase/auth/v1/signup*";

    for (const [status, code, message] of [
        [429, "over_email_send_rate_limit", "ระบบส่งอีเมลยืนยันถึงขีดจำกัด"],
        [400, "email_address_invalid", "กรุณาตรวจสอบการสะกด"],
        [403, "email_address_not_authorized", "ร้านยังส่งอีเมลยืนยันไปยังที่อยู่นี้ไม่ได้"],
        [429, "over_request_rate_limit", "มีคำขอสมัครถี่เกินไป"],
        [500, "unexpected_failure", "ระบบสมัครสมาชิกขัดข้องชั่วคราว"],
        [422, "user_already_exists", "สมัครไม่สำเร็จ"],
    ] as const) {
        await page.route(signup, (route) =>
            route.fulfill({ status, json: { error_code: code, msg: "private error details" } }),
        );
        await submit.click();
        await expect(page.locator("form [role=alert]")).toContainText(message);
        await expect(page.getByText("private error details")).toHaveCount(0);
        await expect(page.locator("#email")).toHaveValue(email);
        await page.unroute(signup);
    }

    // การสมัครที่รอยืนยันอีเมลจะตอบกลับด้วยข้อมูลผู้ใช้โดยไม่มี session
    await page.route(signup, (route) => route.fulfill({ json: { id: "pending", email } }));
    await submit.click();
    await expect(page.getByText("ตรวจสอบอีเมลของคุณ")).toBeVisible();
    await expect(page.getByText(email, { exact: false })).toBeVisible();
    await expect(page.locator("form [role=alert]")).toHaveCount(0);
});

test("ลบบัญชีเองที่หน้าความปลอดภัย → ออกจากระบบ และเข้าสู่ระบบด้วยบัญชีเดิมไม่ได้", async ({ page }) => {
    const { email, submit } = await fillRegistration(page);
    await submit.click();
    await expect(page).toHaveURL(/\/account$/);

    // การ์ดลบบัญชี (account-delete.tsx) → POST /me/delete
    await page.goto("/account/settings");
    await page.locator("#confirm_word").fill("ลบบัญชี");
    await page.locator("#delete_password").fill("E2ePass8");
    await page.getByRole("button", { name: "ลบบัญชีของฉัน" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "ลบบัญชี" }).click();
    await expect(page).toHaveURL(/account=deleted/);

    // บัญชีถูกปิดแล้ว: เข้าสู่ระบบด้วยอีเมล/รหัสเดิมไม่ได้
    await page.goto("/login");
    await page.locator("#identifier").fill(email);
    await page.locator("#password").fill("E2ePass8");
    await page.getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/ไม่ถูกต้อง|ระงับ/)).toBeVisible();
});
