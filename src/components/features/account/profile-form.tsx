"use client";

import { Camera, Lock, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";

import { requestAvatarUpload, updateProfile } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { checkImageFile, compressImage, IMAGE_PRESETS } from "@/lib/image-compress";
import { avatarUrl } from "@/lib/storage-url";
import { getBrowserClient } from "@/lib/supabase/client";
import { GENDER_LABEL } from "@/lib/validators/profile";

import { Avatar } from "./account-nav";

/** ค่าเริ่มต้นของฟอร์ม (มาจาก GET /me/profile ใน app/(main)/account/page.tsx) */
export interface ProfileDefaults {
    username: string | null;
    email: string | null;
    display_name: string;
    first_name: string;
    last_name: string;
    phone: string;
    birth_date: string;
    gender: string;
    line_id: string;
    facebook_url: string;
    marketing_consent: boolean;
    avatar_path: string | null;
}

/** แสดงข้อความผิดของช่องแรก (อ่านเข้าใจกว่าข้อความรวม) */
function errorText(res: { message: string; fieldErrors?: Record<string, string[] | undefined> }) {
    return res.fieldErrors ? (Object.values(res.fieldErrors).flat()[0] ?? res.message) : res.message;
}

/**
 * ฟอร์ม "ข้อมูลบัญชี" — ลูกค้าแก้เองได้ทุกช่อง ยกเว้นชื่อผู้ใช้ (ล็อก) และอีเมล (เปลี่ยนที่หน้าความปลอดภัย)
 * บันทึก → updateProfile (app/actions/account.ts) → PATCH /me/profile (API บันทึกประวัติให้เอง)
 */
export default function ProfileForm({ defaults }: { defaults: ProfileDefaults }) {
    const [pending, start] = useTransition();
    const [avatar, setAvatar] = useState(defaults.avatar_path);
    const [uploading, setUploading] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const name = defaults.display_name || defaults.username || "?";

    // เลือกรูป → ย่อเป็น 256px WebP → ขอลิงก์อัปโหลด → อัปโหลดตรงไป Storage → บันทึก path ทันที
    async function pickAvatar(file: File) {
        const bad = checkImageFile(file);
        if (bad) return void toast.error(bad);
        setUploading(true);
        try {
            const img = await compressImage(file, IMAGE_PRESETS.avatar);
            const signed = await requestAvatarUpload(img.type);
            if (!signed.ok) return void toast.error(signed.message);
            const up = await getBrowserClient()
                .storage.from("avatars")
                .uploadToSignedUrl(signed.data.path, signed.data.token, img.blob, { contentType: img.type });
            if (up.error) return void toast.error("อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
            const res = await updateProfile({ avatar_path: signed.data.path });
            if (!res.ok) return void toast.error(errorText(res));
            setAvatar(signed.data.path);
            toast.success("เปลี่ยนรูปโปรไฟล์แล้ว");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "ย่อรูปไม่สำเร็จ");
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = "";
        }
    }

    async function removeAvatar() {
        if (!(await confirm({ title: "ลบรูปโปรไฟล์?", description: "จะกลับไปใช้ตัวอักษรแรกของชื่อแทน", danger: true })))
            return;
        const res = await updateProfile({ avatar_path: null });
        if (!res.ok) return void toast.error(errorText(res));
        setAvatar(null);
        toast.success("ลบรูปโปรไฟล์แล้ว");
    }

    return (
        <form
            aria-labelledby="profile-title"
            className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
            // onSubmit (ไม่ใช้ form action) — React 19 ล้างช่องหลัง action ทำให้บันทึกไม่ผ่านแล้วค่าที่พิมพ์หาย
            onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                start(async () => {
                    const text = (k: string) => String(fd.get(k) ?? "").trim() || null;
                    const res = await updateProfile({
                        display_name: String(fd.get("display_name") ?? ""),
                        first_name: text("first_name"),
                        last_name: text("last_name"),
                        phone: text("phone"),
                        birth_date: text("birth_date"),
                        gender: text("gender"),
                        line_id: text("line_id"),
                        facebook_url: text("facebook_url"),
                        marketing_consent: fd.get("marketing_consent") === "on",
                    });
                    if (res.ok) toast.success("บันทึกข้อมูลบัญชีแล้ว");
                    else toast.error(errorText(res));
                });
            }}
        >
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="profile-title" className="text-2xl">
                    ข้อมูลบัญชี
                </h2>
                <Button type="submit" loading={pending}>
                    บันทึกการเปลี่ยนแปลง
                </Button>
            </header>
            <input
                type="hidden"
                name="display_name"
                value={defaults.display_name || defaults.username || defaults.email?.split("@")[0] || "สมาชิก"}
            />

            {/* รูปโปรไฟล์ */}
            <div className="flex flex-wrap items-center gap-4">
                <Avatar src={avatarUrl(avatar)} name={name} className="size-16 text-2xl" />
                <div className="flex flex-wrap gap-2">
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="sr-only"
                        id="avatar-file"
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void pickAvatar(f);
                        }}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={uploading}
                        onClick={() => fileRef.current?.click()}
                    >
                        <Camera aria-hidden="true" className="size-4" />
                        {avatar ? "เปลี่ยนรูป" : "อัปโหลดรูป"}
                    </Button>
                    {avatar && (
                        <Button type="button" variant="ghost" size="sm" onClick={removeAvatar}>
                            <Trash2 aria-hidden="true" className="size-4" />
                            ลบรูป
                        </Button>
                    )}
                </div>
                <p className="w-full text-xs text-muted-foreground sm:w-auto">PNG / JPG / WEBP ย่อให้อัตโนมัติ</p>
            </div>

            <div className="space-y-5">
                <section aria-labelledby="account-fields-title" className="space-y-3">
                    <h3 id="account-fields-title" className="text-sm font-semibold">
                        บัญชี
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="ชื่อผู้ใช้" id="username" hint="ตั้งแล้วเปลี่ยนเองไม่ได้ — ติดต่อแอดมินถ้าต้องการแก้">
                            <div className="relative">
                                <Input
                                    id="username"
                                    value={defaults.username ? `@${defaults.username}` : "ยังไม่ได้ตั้ง"}
                                    readOnly
                                    aria-readonly="true"
                                    className="bg-muted/60 pr-10 text-muted-foreground"
                                />
                                <Lock
                                    aria-hidden="true"
                                    className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                            </div>
                        </Field>
                        <Field label="อีเมล" id="email">
                            <div className="flex gap-2">
                                <Input
                                    id="email"
                                    value={defaults.email ?? ""}
                                    readOnly
                                    aria-readonly="true"
                                    className="bg-muted/60 text-muted-foreground"
                                />
                                <Link
                                    href="/account/settings#email"
                                    className="grid shrink-0 place-items-center rounded-md border border-border px-4 text-sm hover:bg-muted"
                                >
                                    เปลี่ยน
                                </Link>
                            </div>
                        </Field>
                    </div>
                </section>

                <section aria-labelledby="personal-fields-title" className="space-y-3 border-t border-border pt-4">
                    <h3 id="personal-fields-title" className="text-sm font-semibold">
                        ข้อมูลส่วนตัว
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="ชื่อ" id="first_name">
                            <Input
                                id="first_name"
                                name="first_name"
                                defaultValue={defaults.first_name}
                                maxLength={60}
                                autoComplete="given-name"
                            />
                        </Field>
                        <Field label="นามสกุล" id="last_name">
                            <Input
                                id="last_name"
                                name="last_name"
                                defaultValue={defaults.last_name}
                                maxLength={60}
                                autoComplete="family-name"
                            />
                        </Field>
                        <Field label="วันเกิด (ไม่บังคับ)" id="birth_date">
                            <Input id="birth_date" name="birth_date" type="date" defaultValue={defaults.birth_date} />
                        </Field>
                        <Field label="เพศ (ไม่บังคับ)" id="gender">
                            <select
                                id="gender"
                                name="gender"
                                defaultValue={defaults.gender}
                                className="h-12 w-full rounded-md border border-input bg-card px-3"
                            >
                                <option value="">— เลือก —</option>
                                {Object.entries(GENDER_LABEL).map(([v, l]) => (
                                    <option key={v} value={v}>
                                        {l}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                </section>

                <section aria-labelledby="contact-fields-title" className="space-y-3 border-t border-border pt-4">
                    <h3 id="contact-fields-title" className="text-sm font-semibold">
                        ช่องทางติดต่อ
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="เบอร์โทรศัพท์ (ไม่บังคับ)" id="phone">
                            <Input
                                id="phone"
                                name="phone"
                                type="tel"
                                inputMode="tel"
                                placeholder="08x-xxx-xxxx"
                                defaultValue={defaults.phone}
                                autoComplete="tel"
                            />
                        </Field>
                        <Field label="LINE ID (ไม่บังคับ)" id="line_id">
                            <Input
                                id="line_id"
                                name="line_id"
                                placeholder="@yourline"
                                defaultValue={defaults.line_id}
                                maxLength={40}
                            />
                        </Field>
                        <div className="sm:col-span-2">
                            <Field label="Facebook (ไม่บังคับ)" id="facebook_url">
                                <Input
                                    id="facebook_url"
                                    name="facebook_url"
                                    type="url"
                                    placeholder="https://facebook.com/..."
                                    defaultValue={defaults.facebook_url}
                                    maxLength={200}
                                />
                            </Field>
                        </div>
                    </div>
                </section>
            </div>
            <label className="flex items-center gap-3 text-sm">
                <input
                    type="checkbox"
                    name="marketing_consent"
                    defaultChecked={defaults.marketing_consent}
                    className="size-4 accent-primary"
                />
                รับข่าวสารและโปรโมชั่น (ยกเลิกได้ทุกเมื่อ)
            </label>
        </form>
    );
}

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
    return (
        <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor={id} className="text-muted-foreground">
                {label}
            </Label>
            {children}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
    );
}
