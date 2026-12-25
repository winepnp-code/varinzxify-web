import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

test("จัดการสมาชิกจากหน้ารายชื่อ: ปรับยอดเงิน เปลี่ยนตำแหน่ง ลบ และยอดตรงกับหน้าสมาชิก", async ({ page, request }) => {
    const admin = await adminToken(request);
    const id = uniq();
    const username = `u${id}`;
    const member = await signUp(request, `member-${id}@e2e.local`, `test-${id}-member`, username);
    const list = `/admin/customers?q=${username}`;
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, list);

    const row = page.getByRole("row").filter({ hasText: username });
    const confirm = (name: string) => page.getByRole("dialog").getByRole("button", { name, exact: true });
    await expect(row).toContainText("ลูกค้า (User)");

    // ปรับยอดเงินจากดินสอในแถว
    await row.getByRole("button", { name: `แก้ไขยอดเงิน @${username}` }).click();
    const panel = page.getByRole("dialog").filter({ hasText: "เติมเงินทั้งหมด" });
    await panel.getByLabel(/ยอดเงินใหม่/).fill("150");
    await panel.getByRole("button", { name: "บันทึกยอดเงิน" }).click();
    await confirm("บันทึกยอดเงิน").last().click();
    await expect(panel).toContainText("ยังไม่มีการเปลี่ยนแปลง");
    await expect(panel.getByLabel(/ยอดเงินใหม่/)).toHaveValue("150");

    // เปลี่ยนตำแหน่งในแผงเดียวกัน
    await panel.getByLabel("ตำแหน่ง", { exact: true }).selectOption("reseller");
    await panel.getByRole("button", { name: "บันทึกตำแหน่ง" }).click();
    await confirm("เปลี่ยนตำแหน่ง").click();
    await expect(panel.getByText("ตัวแทน (Reseller)").first()).toBeVisible();
    await page.waitForTimeout(600);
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
});
