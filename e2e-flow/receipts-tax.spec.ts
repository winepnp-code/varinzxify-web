import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, hideAnnouncement, loginUi, signUp, tinyPng, uniq } from "./helpers";

/**
 * ใบเสร็จ + ใบกำกับภาษี: เงินเข้า = มีใบเสร็จเลขที่เรียงลำดับ · ≥ 1,000 บาทออกใบเต็มรูปทันที · ต่ำกว่านั้นรอทีมงานตรวจ
 * ขอผ่านเว็บได้เฉพาะตัวแทนจำหน่าย · ลูกค้าปลีกไม่เห็นเรื่องใบกำกับ ทีมงานออกให้จากหลังบ้าน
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
        abbreviated_auto: false,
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
    await expect(page.getByRole("heading", { name: "ใบเสร็จรับเงิน", exact: true })).toBeVisible();
    await expect(page.getByText("เอกสารนี้ไม่ใช่ใบกำกับภาษี")).toBeVisible();
    // ใบเสร็จธรรมดาขึ้นชื่อร้าน + เลขผู้เสียภาษี ไม่มีชื่อ/ที่อยู่บริษัท
    await expect(page.getByText("0105567051084", { exact: true })).toBeVisible();
    await expect(page.getByText("บริษัท ตัวอย่าง จำกัด")).toHaveCount(0);
    await shot("1-ใบเสร็จ-มือถือ");
    // QR บนใบเสร็จ → หน้าตรวจสอบ ไม่มีชื่อ/อีเมลลูกค้า
    const verifyLink = new URL((await page.getByRole("link", { name: /สแกนเพื่อตรวจสอบเอกสาร/ }).getAttribute("href"))!);
    await page.goto(verifyLink.pathname);
    await expect(page.getByRole("heading", { name: "เอกสารนี้ออกโดยร้านจริง" })).toBeVisible();
    await expect(page.getByRole("article").getByText(email)).toHaveCount(0);
    await shot("10-ตรวจสอบเอกสาร");

    // ลูกค้าปลีก: ไม่เห็นเมนู ปุ่ม ข้อมูลภาษี หรือหมายเหตุตอนเติมเงิน · เปิดลิงก์ตรงก็กลับไปหน้าใบเสร็จ
    const taxLink = page.locator('a[href="/account/tax-invoices"]');
    for (const path of ["/account", "/account/receipts", "/account/wallet"]) {
        await page.goto(path);
        await expect(page.getByRole("main").first()).toBeVisible();
        await expect(taxLink).toHaveCount(0);
        await expect(page.getByText(/ใบกำกับภาษี/)).toHaveCount(0);
    }
    await page.goto("/account/tax-invoices");
    await expect(page).toHaveURL(/\/account\/receipts$/);

    // เป็นตัวแทนจำหน่ายแล้วจึงเห็นหน้าขอใบกำกับ
    await api(request, admin, "POST", `/admin/customers/${member.id}/reseller`, { reseller: true });

    // บันทึกข้อมูลใบกำกับภาษีในหน้าข้อมูลส่วนตัว → ฟอร์มขอใบกำกับเติมให้เอง
    await page.goto("/account");
    await page.getByRole("button", { name: "เพิ่มข้อมูล" }).click();
    await page.getByLabel("ชื่อ–นามสกุล").last().fill("สมหญิง บันทึกไว้");
    await page.getByLabel("ที่อยู่สำหรับออกใบกำกับภาษี").fill("99/1 ถนนทดสอบ กรุงเทพฯ 10110");
    await page.getByRole("button", { name: "บันทึก", exact: true }).last().click();
    await expect(page.getByText("บันทึกข้อมูลใบกำกับภาษีแล้ว").first()).toBeVisible();
    await expect(page.locator("#tax-profiles")).toContainText("สมหญิง บันทึกไว้");
    await page.locator("#tax-profiles").scrollIntoViewIfNeeded();
    await shot("4-ข้อมูลใบกำกับ-หน้าส่วนตัว");

    // บุคคลธรรมดาไม่กรอกเลขภาษีก็ขอได้ · บุคคลรอทีมงานตรวจทุกยอด
    await page.goto("/account/tax-invoices");
    await expect(page.getByLabel("ชื่อ–นามสกุล")).toHaveValue("สมหญิง บันทึกไว้");
    // เลือกสาขาค้างไว้โดยไม่กรอกเลข แล้วกลับมาเป็นบุคคลธรรมดา ต้องส่งต่อได้
    await page.getByLabel("นิติบุคคล").check();
    await page.locator("#tx-branch").selectOption("branch");
    await page.getByLabel("บุคคลธรรมดา").check();
    for (const [amount, done] of [
        [/1,500/, "ส่งคำขอแล้ว"],
        [/฿10(\.00)?\D/, "ส่งคำขอแล้ว"],
    ] as const) {
        await page.locator("label").filter({ hasText: amount }).first().click();
        await page.getByLabel("ชื่อ–นามสกุล").fill("สมหญิง ทดสอบ");
        await page.getByLabel("ที่อยู่สำหรับออกใบกำกับภาษี").fill("99/1 ถนนทดสอบ กรุงเทพฯ 10110");
        if (String(amount).includes("1,500")) await shot("2-ขอใบกำกับ-มือถือ");
        await page.getByRole("button", { name: "ดูตัวอย่างก่อนส่ง" }).click();
        // ต้องติ๊กว่าตรวจข้อมูลแล้วก่อน จึงกดยืนยันได้
        const send = page.getByRole("button", { name: "ยืนยันส่งคำขอ" });
        await expect(send).toBeDisabled();
        await page.getByRole("checkbox", { name: /ข้อมูลถูกต้อง/ }).check();
        if (String(amount).includes("1,500")) await shot("5-ยืนยันก่อนส่ง-มือถือ");
        await send.click();
        await expect(page.getByText(done).first()).toBeVisible();
    }
    await expect(page.getByText("รอตรวจสอบ").first()).toBeVisible();
    // ทีมงานอนุมัติใบ 1,500 บาท (แยกคิวบุคคลธรรมดา) → ลูกค้าดาวน์โหลดได้
    const people = await api<{ items: { id: string; amount_satang: number; review_reason: string }[] }>(request, admin, "GET", "/admin/tax/requests?status=pending&type=person");
    const first = people.items.find((r) => r.amount_satang === 150_000)!;
    expect(first.review_reason).toBe("ผู้ขอเป็นบุคคลธรรมดา");
    await api(request, admin, "POST", `/admin/tax/requests/${first.id}/review`, { decision: "approve" });
    await page.reload();
    await page.getByRole("link", { name: "ดู / ดาวน์โหลด PDF" }).click();
    await expect(page.getByText(/ออกแทนใบเสร็จรับเงินเลขที่ RT-/)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 900 });
    await shot("3-ใบกำกับเต็มรูป-คอม");
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("3-ใบกำกับเต็มรูป-มือถือ");
    await page.setViewportSize({ width: 1280, height: 900 });

    const queue = await api<{ items: { amount_satang: number; buyer_name: string }[] }>(request, admin, "GET", "/admin/tax/requests?status=pending");
    expect(queue.items.some((r) => r.amount_satang === 1_000)).toBe(true);
    // ข้อมูลผิดหลังออกใบ: ทีมงานยกเลิก → ลูกค้าส่งใหม่ → รอตรวจแม้ยอดถึงขั้นต่ำ → ใบแทนอ้างเลขที่ใบเดิม
    const issued = await api<{ id: string; status: string; invoice_no: string | null; amount_satang: number }[]>(request, member.token, "GET", "/tax/requests");
    const old = issued.find((r) => r.amount_satang === 150_000)!;
    await api(request, admin, "POST", `/admin/tax/requests/${old.id}/void`, { reason: "ชื่อผู้ซื้อผิด" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/account/tax-invoices");
    await page.locator("label").filter({ hasText: `ออกแทนใบเดิม ${old.invoice_no}` }).click();
    await page.getByLabel("ชื่อ–นามสกุล").fill("สมหญิง ถูกต้อง");
    await page.getByRole("button", { name: "ดูตัวอย่างก่อนส่ง" }).click();
    await page.getByRole("checkbox", { name: /ข้อมูลถูกต้อง/ }).check();
    await page.getByRole("button", { name: "ยืนยันส่งคำขอ" }).click();
    await expect(page.getByText("ส่งคำขอแล้ว").first()).toBeVisible();
    const again = await api<{ items: { id: string; replaces: { invoice_no: string } | null }[] }>(request, admin, "GET", "/admin/tax/requests?status=pending");
    const waiting = again.items.find((r) => r.replaces?.invoice_no === old.invoice_no)!;
    const done = await api<{ invoice_id: string }>(request, admin, "POST", `/admin/tax/requests/${waiting.id}/review`, { decision: "approve" });
    await page.goto(`/account/tax-invoices/${done.invoice_id}`);
    await expect(page.getByText(`แทนฉบับเดิมเลขที่ ${old.invoice_no}`)).toBeVisible();
    // หลังบ้าน: ยอดสรุปแยกบริษัท/บุคคล + ค้นรายชื่อ
    await page.context().clearCookies();
    await page.setViewportSize({ width: 1280, height: 900 });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/tax");
    await expect(page.getByRole("heading", { name: /ยอดสรุป/ })).toBeVisible();
    // ยอด 10 บาทยังไม่ได้ออกใบกำกับ → นับเป็นใบเสร็จธรรมดา ไม่แยก VAT
    await expect(page.getByRole("row", { name: /ใบเสร็จธรรมดา/ })).toContainText("—");
    const sum = await api<{ receipt: { count: number; vat_satang: number }; abbreviated: { count: number } }>(request, admin, "GET", "/admin/tax/summary");
    expect(sum.receipt.count).toBeGreaterThan(0);
    expect(sum).toMatchObject({ receipt: { vat_satang: 0 }, abbreviated: { count: 0 } });
    await shot("7-หน้าภาษี-คำขอ");
    // ลูกค้าปลีกติดต่อร้าน: ทีมงานค้นใบเสร็จ กรอกข้อมูลผู้ซื้อ แล้วออกใบให้ (ใบ 10 บาท)
    await api(request, admin, "POST", `/admin/customers/${member.id}/reseller`, { reseller: false });
    const receipts = await api<{ receipt_no: string; amount_satang: number }[]>(request, member.token, "GET", "/receipts");
    await page.getByRole("button", { name: "ออกใบกำกับให้ลูกค้า" }).click();
    await page.getByLabel("เลขที่ใบเสร็จของลูกค้า").fill(receipts.find((r) => r.amount_satang === 1_000)!.receipt_no);
    await page.getByRole("button", { name: "ค้นใบเสร็จ" }).click();
    await expect(page.getByLabel("อีเมลสำหรับรับเอกสาร")).toHaveValue(email);
    await page.getByLabel("ชื่อ–นามสกุล").fill("สมชาย ลูกค้าปลีก");
    await page.getByLabel("ที่อยู่สำหรับออกใบกำกับภาษี").fill("5 ถนนทดสอบ กรุงเทพฯ 10110");
    await shot("9-ออกใบกำกับให้ลูกค้า");
    await page.getByRole("button", { name: "ออกใบกำกับภาษี", exact: true }).click();
    await page.getByRole("button", { name: "ออกใบกำกับ", exact: true }).click();
    await expect(page.getByText("ออกใบกำกับภาษีแล้ว").first()).toBeVisible();
    await page.getByRole("link", { name: "ใบที่ออกแล้ว" }).click();
    await page.getByPlaceholder("ค้นชื่อผู้ซื้อ เลขผู้เสียภาษี หรือเลขที่ใบ").fill("สมหญิง ถูกต้อง");
    await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await expect(page.getByRole("cell", { name: /สมหญิง ถูกต้อง/ }).first()).toBeVisible();
    await expect(page.getByText(old.invoice_no!, { exact: true })).toHaveCount(0);
    // ลิงก์เดิมพามาหน้าภาษีรวม
    await page.goto("/admin/tax-invoices");
    await expect(page).toHaveURL(/\/admin\/tax\?.*tab=invoices/);
    await expect(page.getByText(old.invoice_no!, { exact: true })).toBeVisible();
    await shot("6-ยอดสรุป-หลังบ้าน");
    await page.goto("/admin/settings/tax");
    await expect(page).toHaveURL(/\/admin\/tax\?tab=settings/);
    await expect(page.getByLabel("ชื่อผู้ขาย")).toBeVisible();
    await shot("8-ตั้งค่าภาษี");
    await api(request, admin, "PUT", "/admin/settings/tax", { ...tax, seller_tax_id: "" }); // คืนค่าให้เทสต์อื่น (เลขตัวอย่างใน seed ยาวเกินกว่าจะบันทึกกลับ)
});
