import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, uniq } from "./helpers";

test("บันทึกฟอนต์สำเร็จกลับหน้าฟอนต์ทั้งหมด เก็บข้อมูลไว้เมื่อมีข้อผิดพลาดหรือยังแก้ค้างอีกส่วน", async ({ page, request }) => {
    const token = await adminToken(request);
    const id = uniq();
    const name = `Font ${id}`;
    const list = "/admin/fonts";
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const expectList = async () => {
        await expect(page).toHaveURL(list);
        await expect(page.getByRole("heading", { level: 1, name: "ฟอนต์ทั้งหมด" })).toBeVisible();
    };
    await api(request, token, "POST", "/admin/r/font_families", { name: `Family ${id}`, active: true });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, `${list}/prices`);

    const price = page.getByLabel(/^ราคากลาง Personal Use/);
    const original = page.getByLabel(/^ราคาเต็ม Personal Use/);
    await price.fill("29");
    await original.fill("20");
    await button("บันทึกราคากลาง").click();
    await expect(page.getByText(/ต้องมากกว่าราคากลาง/)).toBeVisible();
    await expect(price).toHaveValue("29");
    await original.fill("49");
    await button("บันทึกราคากลาง").click();
    await expectList();

    await page.goto(`${list}/new`);
    const title = page.getByPlaceholder("เช่น Mintai Cloud");
    await title.fill(name);
    await button("บันทึกฟอนต์").click();
    await expectList();
    await page.getByRole("link", { name: new RegExp(name) }).click();
    await title.fill(`${name} updated`);
    await button("บันทึกข้อมูลและราคา").click();
    await expectList();

    await page.getByRole("link", { name: new RegExp(`${name} updated`) }).click();
    const sample = page.getByLabel("ข้อความตัวอย่างบนการ์ด");
    await sample.fill(`Sample ${id}`);
    await button("บันทึกข้อมูลฟอนต์").click();
    await expectList();
    await expect(page.getByText(`Sample ${id}`, { exact: true })).toBeVisible();

    // สร้างแล้วไปอัปไฟล์เป็นทางเลือกแยกจากปุ่มบันทึกปกติ
    await page.goto(`${list}/new`);
    await title.fill(`Upload ${id}`);
    await button("สร้างฟอนต์ แล้วไปอัปไฟล์").click();
    await expect(page).toHaveURL(/\/admin\/fonts\/[\da-f-]+#font-files$/);
    await title.fill(`Changed ${id}`);
    await sample.fill(`Pending ${id}`);
    await button("บันทึกข้อมูลและราคา").click();
    await expect(page.getByText("ยังไม่ได้บันทึกส่วนไฟล์และหน้าฟอนต์")).toBeVisible();
    await expect(sample).toHaveValue(`Pending ${id}`);
    await button("บันทึกข้อมูลฟอนต์").click();
    await expectList();
    await expect(page.getByText(`Pending ${id}`, { exact: true })).toBeVisible();
});
