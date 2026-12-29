import { expect, test } from "@playwright/test";

import { adminToken, api, hideAnnouncement, loginUi, signUp, tinyPng, uniq } from "./helpers";

/**
 * ใบเสร็จ + ใบกำกับภาษี: เงินเข้า = มีใบเสร็จเลขที่เรียงลำดับ · ≥ 1,000 บาทออกใบเต็มรูปทันที · ต่ำกว่านั้นรอทีมงานตรวจ
 * VARINZXIFY_SHOT_DIR = โฟลเดอร์เก็บภาพหน้าจอ (ไม่ตั้ง = ไม่ถ่าย)
 */
test("ลูกค้าดูใบเสร็จและขอใบกำกับภาษีตามยอด", async ({ page, request }) => {
    const shot = async (name: string) => {
        const dir = process.env.VARINZXIFY_SHOT_DIR;
        if (!dir) return;
        // ขยายหน้าจอให้สูงพอ แถบเมนูล่างจะไม่บังเนื้อหา
        const size = page.viewportSize()!;
        await page.setViewportSize({ width: size.width, height: 1700 });
        await page.screenshot({ path: `${dir}/${name}.png` });
        await page.setViewportSize(size);
    };
    const admin = await adminToken(request);
    const tax = await api<Record<string, unknown>>(request, admin, "GET", "/admin/settings/tax");
    await api(request, admin, "PUT", "/admin/settings/tax", {
        ...tax,
        vat_registered: true,
        abbreviated_auto: true,
        seller_name: "บริษัท ตัวอย่าง จำกัด",
        seller_tax_id: "0105567051084",
        seller_branch: "สำนักงานใหญ่",
        seller_address: "1 ถนนตัวอย่าง กรุงเทพมหานคร 10510",
    });
    // บัญชีรับโอนที่ใช้ตรวจสลิป
    const payment = await api<Record<string, unknown>>(request, admin, "GET", "/admin/settings/payment_info");
    await api(request, admin, "PUT", "/admin/settings/payment_info", {
        ...payment,
        bank_transfer: true,
        accounts: [{ bank: "kbank", account_name: "ร้านทดสอบ", account_no: "1234567890", enabled: true, note: "" }],
    });
    const id = uniq();
    const email = `tax-${id}@e2e.local`;
    const member = await signUp(request, email, "E2ePass8", `t_${id}`.slice(0, 20));
    for (const amount of [150_000, 1_000]) {
        const up = await api<{ path: string; signed_url: string }>(request, member.token, "POST", "/wallet/topups/upload", {
            content_type: "image/png",
        });
        expect((await request.put(up.signed_url, { headers: { "Content-Type": "image/png" }, data: Buffer.concat([tinyPng, Buffer.from(`${id}${amount}`)]) })).ok()).toBeTruthy();
        const topup = await api<{ id: string }>(request, member.token, "POST", "/wallet/topups", {
            amount_satang: amount,
            storage_path: up.path,
        });
        await api(request, admin, "POST", "/admin/wallet/topups/review", {
            topup_id: topup.id,
            decision: "approve",
            trans_ref: `TAX-${id}-${amount}`,
            receiver_account: "1234567890",
            verified_amount_satang: amount,
            transferred_at: new Date().toISOString(),
        });
    }

    await hideAnnouncement(page, request, admin);
    await page.setViewportSize({ width: 390, height: 844 });
    await loginUi(page, email, "E2ePass8", "/account/receipts");
    await expect(page.getByText(/RT-\d{6}-\d{4}/)).toHaveCount(2);
    await page.getByRole("link", { name: "ดูใบเสร็จ" }).last().click();
    await expect(page.getByRole("heading", { name: "ใบเสร็จรับเงิน/ใบกำกับภาษีอย่างย่อ" })).toBeVisible();
    await expect(page.getByText("ราคารวมภาษีมูลค่าเพิ่มแล้ว")).toBeVisible();
    await shot("1-ใบเสร็จ-มือถือ");

    // บุคคลธรรมดาไม่กรอกเลขภาษีก็ขอได้ · 1,500 บาทออกทันที · 10 บาทรอตรวจ
    await page.goto("/account/tax-invoices");
    // เลือกสาขาค้างไว้โดยไม่กรอกเลข แล้วกลับมาเป็นบุคคลธรรมดา ต้องส่งต่อได้
    await page.getByLabel("นิติบุคคล").check();
    await page.locator("#tx-branch").selectOption("branch");
    await page.getByLabel("บุคคลธรรมดา").check();
    for (const [amount, done] of [
        [/1,500/, "ออกใบกำกับภาษีแล้ว"],
        [/฿10(\.00)?\D/, "ส่งคำขอแล้ว"],
    ] as const) {
        await page.locator("label").filter({ hasText: amount }).first().click();
        await page.getByLabel("ชื่อ–นามสกุล").fill("สมหญิง ทดสอบ");
        await page.getByLabel("ที่อยู่สำหรับออกใบกำกับภาษี").fill("99/1 ถนนทดสอบ กรุงเทพฯ 10110");
        if (done === "ออกใบกำกับภาษีแล้ว") await shot("2-ขอใบกำกับ-มือถือ");
        await page.getByRole("button", { name: "ดูตัวอย่างก่อนส่ง" }).click();
        await page.getByRole("button", { name: "ยืนยันส่งคำขอ" }).click();
        await expect(page.getByText(done).first()).toBeVisible();
    }
    await expect(page.getByText("รอตรวจสอบ")).toBeVisible();
    await page.getByRole("link", { name: "ดู / ดาวน์โหลด PDF" }).click();
    await expect(page.getByText(/ยกเลิกใบกำกับภาษีอย่างย่อเลขที่ RT-/)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 900 });
    await shot("3-ใบกำกับเต็มรูป-คอม");

    const queue = await api<{ items: { amount_satang: number; buyer_name: string }[] }>(request, admin, "GET", "/admin/tax/requests?status=pending");
    expect(queue.items.some((r) => r.amount_satang === 1_000)).toBe(true);
    await api(request, admin, "PUT", "/admin/settings/tax", { ...tax, seller_tax_id: "" }); // คืนค่าให้เทสต์อื่น (เลขตัวอย่างใน seed ยาวเกินกว่าจะบันทึกกลับ)
});
