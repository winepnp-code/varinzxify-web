import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, tinyPng, uniq } from "./helpers";

test("จัดการสมาชิกจากหน้ารายชื่อ: ปรับยอดเงิน เปลี่ยนตำแหน่ง ลบ และยอดตรงกับหน้าสมาชิก", async ({ page, request }) => {
    const admin = await adminToken(request);
    const id = uniq();
    const username = `u${id}`;
    const member = await signUp(request, `member-${id}@e2e.local`, `test-${id}-member`, username);
    const list = `/admin/customers?q=${username}`;

    // เติมเงิน 100 บาทด้วยสลิป แล้วแอดมินอนุมัติ → แผงต้องบอกว่าเติมด้วยการแนบสลิป
    const bankAccount = "1234567890";
    const payment = await api<Record<string, unknown>>(request, admin, "GET", "/admin/settings/payment_info");
    await api(request, admin, "PUT", "/admin/settings/payment_info", {
        ...payment,
        bank_transfer: true,
        accounts: [{ bank: "kbank", account_name: "ร้านทดสอบ", account_no: bankAccount, enabled: true, note: "" }],
    });
    const upload = await api<{ path: string; signed_url: string }>(request, member.token, "POST", "/wallet/topups/upload", { content_type: "image/png" });
    const sent = await request.put(upload.signed_url, { headers: { "content-type": "image/png" }, data: tinyPng });
    expect(sent.ok(), await sent.text()).toBeTruthy();
    const topup = await api<{ id: string }>(request, member.token, "POST", "/wallet/topups", { amount_satang: 10000, storage_path: upload.path });
    await api(request, admin, "POST", "/admin/wallet/topups/review", {
        topup_id: topup.id,
        decision: "approve",
        trans_ref: `E2E-${id}`,
        receiver_account: bankAccount,
        verified_amount_satang: 10000,
        transferred_at: new Date().toISOString(),
    });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, list);

    const row = page.getByRole("row").filter({ hasText: username });
    const confirm = (name: string) => page.getByRole("dialog").getByRole("button", { name, exact: true });
    await expect(row).toContainText("ลูกค้า (User)");

    // ปรับยอดเงินจากดินสอในแถว
    await row.getByRole("button", { name: `แก้ไขยอดเงิน @${username}` }).click();
    const panel = page.getByRole("dialog").filter({ hasText: "เติมเงินทั้งหมด" });
    await expect(panel).toContainText("โอนธนาคาร แนบสลิป");
    await panel.getByLabel(/ยอดเงินใหม่/).fill("150");
    await panel.getByRole("button", { name: "บันทึกยอดเงิน" }).click();
    await confirm("บันทึกยอดเงิน").last().click();
    await expect(panel).toContainText("ยังไม่มีการเปลี่ยนแปลง");
    await expect(panel.getByLabel(/ยอดเงินใหม่/)).toHaveValue("150");

    // บอกว่าใครเป็นคนเพิ่มเงิน เท่าไร จากยอดไหนเป็นยอดไหน
    const added = panel.getByRole("listitem").filter({ hasText: "เพิ่มเงิน" });
    await expect(added).toContainText("โดย Admin");
    await expect(added).toContainText("+฿50");
    await expect(added).toContainText("฿100 → ฿150");
    await added.scrollIntoViewIfNeeded();
    await page.screenshot({ path: test.info().outputPath("actor.png") });

    // เปลี่ยนตำแหน่งในแผงเดียวกัน
    await panel.getByLabel("ตำแหน่ง", { exact: true }).selectOption("reseller");
    await panel.getByRole("button", { name: "บันทึกตำแหน่ง" }).click();
    await confirm("เปลี่ยนตำแหน่ง").click();
    await expect(panel.getByText("ตัวแทน (Reseller)").first()).toBeVisible();
    await page.waitForTimeout(600);
    await panel.getByText("เติมเงินล่าสุด").scrollIntoViewIfNeeded();
    await page.screenshot({ path: test.info().outputPath("panel.png") });
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(row).toContainText("ตัวแทน (Reseller)");
    await expect(row).toContainText("฿150");
    await page.screenshot({ path: test.info().outputPath("list.png") });

    // หน้าสมาชิกเห็นยอดเดียวกัน
    const detail = await api<{ profile: { balance_satang: number } }>(request, admin, "GET", `/admin/customers/${member.id}`);
    expect(detail.profile.balance_satang).toBe(15000);
    await page.goto(`/admin/customers/${member.id}`);
    await expect(page.locator("#wallet")).toContainText("฿150");
    await expect(page.locator("#wallet").getByRole("listitem").filter({ hasText: "เพิ่มเงิน" })).toContainText("โดย Admin");
    await page.locator("#wallet").screenshot({ path: test.info().outputPath("detail.png") });

    // มีเงินเหลือ = เตือน ไม่ลบ · ยอดเป็น 0 แล้วลบได้
    await page.goto(list);
    const trash = row.getByRole("button", { name: `ลบสมาชิก @${username}` });
    await trash.click();
    await expect(page.getByText(/ปรับยอดเงินเป็น 0 ก่อนลบ/)).toBeVisible();
    await api(request, admin, "POST", `/admin/customers/${member.id}/balance`, { set_satang: 0, expected_satang: 15000 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.waitForTimeout(600);
    await page.screenshot({ path: test.info().outputPath("mobile.png") });
    await trash.click();
    await confirm("ลบสมาชิก").click();
    await expect(page.getByText("ลบสมาชิกแล้ว")).toBeVisible();
    await expect(row).toHaveCount(0);

    // เจ้าของร้านปรับยอดเงินของตัวเองได้ ทั้งในหน้ารายชื่อและหน้าสมาชิก
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`/admin/customers?q=${FLOW.adminEmail}`);
    const own = page.getByRole("row").filter({ hasText: "เจ้าของร้าน (Super Admin)" });
    await own.getByRole("button", { name: /^แก้ไขยอดเงิน/ }).click();
    const ownPanel = page.getByRole("dialog").filter({ hasText: "เติมเงินทั้งหมด" });
    await ownPanel.getByLabel(/ยอดเงินใหม่/).fill("75");
    await ownPanel.getByRole("button", { name: "บันทึกยอดเงิน" }).click();
    await confirm("บันทึกยอดเงิน").last().click();
    await expect(ownPanel).toContainText("ยังไม่มีการเปลี่ยนแปลง");
    await page.screenshot({ path: test.info().outputPath("owner.png") });
    await ownPanel.getByRole("link", { name: "ดูข้อมูลทั้งหมด" }).click();
    await expect(page.locator("#wallet").getByLabel(/ยอดเงินใหม่/)).toHaveValue("75");
});
