"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteAccount } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm } from "@/components/ui/overlay";
import { accountDelete, DELETE_CONFIRM_WORD } from "@/lib/validators/profile";

/**
 * ลบบัญชีของตัวเอง (หน้า /account/settings การ์ดสุดท้าย)
 * → deleteAccount (app/actions/account.ts) → POST /me/delete (varinzxify-api user.service.ts deleteMe)
 * API ไม่ให้ลบถ้ายังมีเงินในกระเป๋าหรือคำสั่งซื้อค้าง และแจ้งเหตุผลกลับมาแสดงใต้ฟอร์ม
 * บัญชีที่สมัครด้วย Google/Discord/Facebook อย่างเดียว (hasPassword = false) ไม่ต้องใส่รหัสผ่าน
 */
export function AccountDeleteForm({ hasPassword }: { hasPassword: boolean }) {
    const [pending, start] = useTransition();
    const [error, setError] = useState<string | null>(null);

    return (
        <form
            id="delete-account"
            aria-labelledby="delete-title"
            className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-destructive/40 bg-card p-5 shadow-sm sm:p-6"
            onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                start(async () => {
                    setError(null);
                    const input = {
                        confirm: String(fd.get("confirm_word") ?? "").trim(),
                        password: hasPassword ? String(fd.get("delete_password") ?? "") : undefined,
                    };
                    const check = accountDelete.safeParse(input);
                    if (!check.success) return setError(check.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง");
                    if (hasPassword && !input.password) return setError("กรุณากรอกรหัสผ่าน");
                    const ok = await confirm({
                        title: "ลบบัญชีถาวร?",
                        description:
                            "ข้อมูลส่วนตัวจะถูกลบและเข้าสู่ระบบด้วยบัญชีนี้ไม่ได้อีก ประวัติคำสั่งซื้อที่ร้านต้องเก็บตามกฎหมายจะไม่ผูกกับชื่อคุณ ย้อนกลับไม่ได้",
                        confirmText: "ลบบัญชี",
                        danger: true,
                    });
                    if (!ok) return;
                    // สำเร็จ = server action พาไปหน้าแรกเอง · ไม่สำเร็จ = แสดงเหตุผลจาก API
                    const res = await deleteAccount(check.data);
                    if (res && !res.ok) setError(res.message);
                });
            }}
        >
            <h2 id="delete-title" className="flex items-center gap-2 text-lg text-destructive">
                <Trash2 aria-hidden="true" className="size-5" /> ลบบัญชี
            </h2>
            <p className="text-sm text-muted-foreground">
                ลบข้อมูลส่วนตัว (ชื่อ อีเมล เบอร์ รูป ข้อมูลใบกำกับภาษี) และปิดบัญชีถาวร ก่อนลบต้องใช้เงินในกระเป๋าให้หมด
                และไม่มีคำสั่งซื้อที่ยังดำเนินการอยู่
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                    <Label htmlFor="confirm_word">พิมพ์คำว่า “{DELETE_CONFIRM_WORD}” เพื่อยืนยัน</Label>
                    <Input id="confirm_word" name="confirm_word" autoComplete="off" required />
                </div>
                {hasPassword && (
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="delete_password">รหัสผ่าน</Label>
                        <Input
                            id="delete_password"
                            name="delete_password"
                            type="password"
                            autoComplete="current-password"
                            required
                        />
                    </div>
                )}
            </div>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            <Button
                type="submit"
                loading={pending}
                variant="outline"
                className="w-fit border-destructive/50 text-destructive hover:bg-destructive/10"
            >
                ลบบัญชีของฉัน
            </Button>
        </form>
    );
}
