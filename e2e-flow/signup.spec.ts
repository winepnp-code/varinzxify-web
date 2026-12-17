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

/** สมัครแล้วกดลิงก์ยืนยัน (โหมดพัฒนา API คืนลิงก์มาแทนการส่งอีเมลจริง) → เข้าบัญชี */
async function registerAndConfirm(page: Page) {
    const { email, submit } = await fillRegistration(page);
    await submit.click();
    await expect(page.getByText("ตรวจสอบอีเมลของคุณ")).toBeVisible();
    await expect(page.getByRole("button", { name: "ส่งอีเมลยืนยันอีกครั้ง" })).toBeVisible();
    await page.getByRole("link", { name: /เปิดลิงก์ยืนยัน/ }).click();
    await expect(page).toHaveURL(/\/account$/);
    return email;
}

test("สมัครผ่านฟอร์ม → API ส่งลิงก์ยืนยันของร้าน → กดลิงก์แล้วเข้าบัญชีลูกค้าได้", async ({ page }) => {
    const email = await registerAndConfirm(page);
    await expect(page.locator("aside").getByText(email)).toBeVisible();
});

test("ลิงก์ยืนยันใช้ซ้ำไม่ได้ และลืมรหัสผ่านตอบเหมือนกันทุกอีเมล", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=not-a-real-token&type=signup&next=/account");
    await expect(page).toHaveURL(/\/login\?error=link_expired/);
    await expect(page.getByText("ลิงก์ยืนยันหมดอายุหรือถูกใช้ไปแล้ว")).toBeVisible();

    await page.goto("/forgot-password");
    await page.locator("#email").fill(`nobody_${uniq()}@e2e.local`);
    await page.getByRole("button", { name: "ส่งลิงก์ตั้งรหัสผ่านใหม่" }).click();
    await expect(page.getByText("ส่งลิงก์แล้ว")).toBeVisible();
});

test("ลิงก์เจ้าของไม่ครบหรือหมดอายุ แจ้งทางขอลิงก์ใหม่โดยไม่เปิดช่องตั้งรหัส", async ({ page }) => {
    await page.goto("/auth/accept-invite");
    await expect(page.getByRole("link", { name: "ขอลิงก์ตั้งรหัสผ่านใหม่" })).toBeVisible();
    await page.goto("/auth/accept-invite#error=access_denied&error_code=otp_expired");
    await expect(page.getByText(/คำเชิญหมดอายุ/)).toBeVisible();
    await expect(page.locator("#password")).toHaveCount(0);
    await page.getByRole("link", { name: "ขอลิงก์ตั้งรหัสผ่านใหม่" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
});

test("ลบบัญชีเองที่หน้าความปลอดภัย → ออกจากระบบ และเข้าสู่ระบบด้วยบัญชีเดิมไม่ได้", async ({ page }) => {
    const email = await registerAndConfirm(page);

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
