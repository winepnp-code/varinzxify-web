"use client";

import { useState, useTransition } from "react";

import { updateProfile } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";

export default function ProfileForm({
    defaults,
}: {
    defaults: { display_name: string; phone: string; marketing_consent: boolean };
}) {
    const [pending, start] = useTransition();
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    return (
        <form
            className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
            action={(fd) =>
                start(async () => {
                    const res = await updateProfile({
                        display_name: fd.get("display_name"),
                        phone: fd.get("phone") || null,
                        marketing_consent: fd.get("marketing_consent") === "on",
                    });
                    setMsg(
                        res.ok
                            ? { ok: true, text: "บันทึกแล้ว" }
                            : {
                                  ok: false,
                                  text: res.fieldErrors
                                      ? (Object.values(res.fieldErrors).flat()[0] ?? res.message)
                                      : res.message,
                              },
                    );
                })
            }
        >
            <h2 className="text-lg">ข้อมูลส่วนตัว</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                    <Label htmlFor="display_name">ชื่อที่แสดง</Label>
                    <Input id="display_name" name="display_name" defaultValue={defaults.display_name} required />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="phone">เบอร์โทร</Label>
                    <Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={defaults.phone} />
                </div>
            </div>
            <label className="flex items-center gap-3 text-sm">
                <input
                    type="checkbox"
                    name="marketing_consent"
                    defaultChecked={defaults.marketing_consent}
                    className="size-4 accent-[var(--primary)]"
                />
                รับข่าวสารและโปรโมชั่น (ยกเลิกได้ทุกเมื่อ)
            </label>
            {msg &&
                (msg.ok ? (
                    <p role="status" className="text-sm text-success">
                        {msg.text}
                    </p>
                ) : (
                    <FieldError>{msg.text}</FieldError>
                ))}
            <Button type="submit" className="w-fit" disabled={pending}>
                บันทึก
            </Button>
        </form>
    );
}
