import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi } from "./helpers";

type PaymentInfo = { accounts?: { account_no: string }[]; wallet_credit?: { qr_provider: string; receiver_name: string } };

test("ศูนย์การเงิน: รวมทุกส่วนในหน้าเดียว ลิงก์เดิมใช้ได้ และบันทึกแต่ละส่วนไม่ทับกัน", async ({ page, request }) => {
    const admin = await adminToken(request);
    const read = () => api<PaymentInfo>(request, admin, "GET", "/admin/settings/payment_info");
    const before = await read();
    await api(request, admin, "PUT", "/admin/settings/payment_info", {
        ...before,
        accounts: [{ bank: "kbank", account_name: "ร้านทดสอบ", account_no: "1234567890", enabled: true, note: "" }],
    });

    // ลิงก์เดิมพามาหน้าใหม่ และมีครบทุกส่วน
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/settings/payment_info");
    await expect(page).toHaveURL(/\/admin\/money/);
    for (const name of ["QR เติมเครดิต", "ช่องทางและบัญชีรับเงิน", "FluxGate", "FeelFreePay · พร้อมเพย์ QR", /^wePAY/, /^เชื่อมต่อ wePAY/])
        await expect(page.getByRole("heading", { name, level: 2, exact: typeof name === "string" })).toBeVisible();

    // ยังไม่มีคีย์ = สลับไปใช้ไม่ได้ (กัน QR ของร้านดับ)
    await expect(page.getByRole("button", { name: "สลับมาใช้ FluxGate" })).toHaveCount(0);

    // บันทึกชื่อผู้รับ → บัญชีรับโอนคงเดิม
    await page.getByLabel(/ชื่อผู้รับเงินที่ลูกค้าเห็น/).fill("ร้านทดสอบ จำกัด");
    await page.getByRole("button", { name: "บันทึกชื่อผู้รับ" }).click();
    await expect.poll(async () => (await read()).wallet_credit?.receiver_name).toBe("ร้านทดสอบ จำกัด");
    expect((await read()).accounts?.[0]?.account_no).toBe("1234567890");

    // บันทึกบัญชีรับโอนต่อโดยไม่โหลดหน้าใหม่ → ชื่อผู้รับและผู้ให้บริการคงเดิม
    await expect(page.getByRole("button", { name: "บันทึกชื่อผู้รับ" })).toBeDisabled();
    await page.getByLabel("เลขบัญชี", { exact: true }).fill("9876543210");
    await page.getByRole("button", { name: "บันทึก", exact: true }).click();
    await expect.poll(async () => (await read()).accounts?.[0]?.account_no).toBe("9876543210");
    expect((await read()).wallet_credit).toMatchObject({ qr_provider: "omise", receiver_name: "ร้านทดสอบ จำกัด" });

    await api(request, admin, "PUT", "/admin/settings/payment_info", before);
});
