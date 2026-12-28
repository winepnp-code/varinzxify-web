import { expect, test } from "@playwright/test";

import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

/** หน้ากระเป๋าเงินต้องเปิดได้เมื่อมีรายการหักเงิน (ซื้อของ/ทีมงานหัก) ในประวัติ · เคยล่มเพราะ formatTHB ไม่รับยอดติดลบ */
test("หน้ากระเป๋าเงินแสดงทั้งรายการเงินเข้าและหักเงิน", async ({ page, request }) => {
    const admin = await adminToken(request);
    const id = uniq();
    const email = `wallet-${id}@e2e.local`;
    const member = await signUp(request, email, "E2ePass8", `w_${id}`.slice(0, 20));
    for (const delta_satang of [10_000, -2_500])
        await api(request, admin, "POST", `/admin/customers/${member.id}/balance`, { delta_satang });

    await loginUi(page, email, "E2ePass8", "/account/wallet");
    await expect(page.getByRole("heading", { name: "ประวัติการใช้เงิน" })).toBeVisible();
    await expect(page.getByText(/^\+฿100(\.00)?$/)).toBeVisible();
    await expect(page.getByText(/^-฿25(\.00)?$/)).toBeVisible();
    await page.goto("/topup");
    await expect(page.getByRole("heading", { name: "เติมเครดิต" })).toBeVisible();
});
