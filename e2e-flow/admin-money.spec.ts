import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi } from "./helpers";

type PaymentInfo = { accounts?: { account_no: string }[]; wallet_credit?: { min_satang?: number; qr_provider: string; receiver_name: string } };

test("ศูนย์การเงิน: รวมทุกส่วนในหน้าเดียว ลิงก์เดิมใช้ได้ และบันทึกแต่ละส่วนไม่ทับกัน", async ({ page, request }) => {
    const admin = await adminToken(request);
    const read = () => api<PaymentInfo>(request, admin, "GET", "/admin/settings/payment_info");
    const before = await read();
    await api(request, admin, "PUT", "/admin/settings/payment_info", {
        ...before,
        accounts: [{ bank: "kbank", account_name: "ร้านทดสอบ", account_no: "1234567890", enabled: true, note: "" }],
    });

    try {
        // ลิงก์เดิมพามาหน้าใหม่ และมีครบทุกส่วน
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/settings/payment_info");
        await expect(page).toHaveURL(/\/admin\/money/);
        // ลิงก์บัญชีเดิมเปิดหัวข้อบัญชีให้เลย · หัวข้ออื่นกดจากการ์ดสรุป
        const open = (name: RegExp) => page.getByRole("group", { name: "หัวข้อในศูนย์การเงิน" }).getByRole("button", { name }).click();
        await expect(page.getByRole("heading", { name: /^บัญชีรับโอน/ })).toBeVisible();
        await open(/wePAY/);
        await expect(page.getByRole("heading", { name: /^เชื่อมต่อ wePAY/ })).toBeVisible();
        await expect(page.getByRole("heading", { name: /^บัญชีรับโอน/ })).toBeHidden();
        await open(/QR/);
        for (const name of [/QR เติมเครดิต$/, "คีย์ FluxGate", "คีย์ FeelFreePay"])
            await expect(page.getByRole("heading", { name })).toBeVisible();

        // ยังไม่มีคีย์ = สลับไปใช้ไม่ได้ (กัน QR ของร้านดับ)
        await expect(page.getByRole("button", { name: "สลับมาใช้ FluxGate" })).toHaveCount(0);

        // บันทึกชื่อผู้รับ → บัญชีรับโอนคงเดิม
        await page.getByLabel(/ชื่อผู้รับเงินที่ลูกค้าเห็น/).fill("ร้านทดสอบ จำกัด");
        await page.getByRole("button", { name: "บันทึกชื่อผู้รับ" }).click();
        await expect.poll(async () => (await read()).wallet_credit?.receiver_name).toBe("ร้านทดสอบ จำกัด");
        expect((await read()).accounts?.[0]?.account_no).toBe("1234567890");

        // บันทึกบัญชีรับโอนต่อโดยไม่โหลดหน้าใหม่ → ชื่อผู้รับและผู้ให้บริการคงเดิม
        await expect(page.getByRole("button", { name: "บันทึกชื่อผู้รับ" })).toBeDisabled();
        await open(/บัญชีรับเงิน/);
        await page.getByLabel("เลขบัญชี", { exact: true }).fill("9876543210");
        await page.getByLabel("ขั้นต่ำ (บาท)").fill("5");
        await page.getByRole("button", { name: "บันทึก", exact: true }).click();
        await expect.poll(async () => (await read()).accounts?.[0]?.account_no).toBe("9876543210");
        expect((await read()).wallet_credit).toMatchObject({ min_satang: 500, qr_provider: "omise", receiver_name: "ร้านทดสอบ จำกัด" });
    } finally {
        // ทุกเทสต์ใช้ฐานเดียวกัน → คืนค่าเดิมแม้เทสต์ล้ม
        await api(request, admin, "PUT", "/admin/settings/payment_info", before);
    }
});

test("ศูนย์การเงิน: บันทึกบัญชีจากหน้าที่เปิดค้างไว้ ไม่ย้อนผู้ให้บริการ QR และชื่อผู้รับ", async ({ page, request }) => {
    const admin = await adminToken(request);
    const read = () => api<PaymentInfo>(request, admin, "GET", "/admin/settings/payment_info");
    const before = await read();
    const accounts = [{ bank: "kbank", account_name: "ร้านทดสอบ", account_no: "1234567890", enabled: true, note: "" }];
    await api(request, admin, "PUT", "/admin/settings/payment_info", { ...before, accounts });

    try {
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/money#accounts");
        await expect(page.getByLabel("เลขบัญชี", { exact: true })).toHaveValue("1234567890");

        // ระหว่างที่หน้านี้เปิดค้าง มีคนสลับผู้ให้บริการ QR จากอีกแท็บ
        const latest = await read();
        await api(request, admin, "PUT", "/admin/settings/payment_info", {
            ...latest,
            wallet_credit: { ...latest.wallet_credit, qr_provider: "fluxgate", receiver_name: "ร้านจากอีกแท็บ" },
        });

        await page.getByLabel("เลขบัญชี", { exact: true }).fill("9876543210");
        await page.getByRole("button", { name: "บันทึก", exact: true }).click();
        await expect.poll(async () => (await read()).accounts?.[0]?.account_no).toBe("9876543210");
        expect((await read()).wallet_credit).toMatchObject({ qr_provider: "fluxgate", receiver_name: "ร้านจากอีกแท็บ" });
    } finally {
        await api(request, admin, "PUT", "/admin/settings/payment_info", before);
    }
});
