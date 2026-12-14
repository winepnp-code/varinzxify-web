"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";

import styles from "./mascot.module.css";

const avatars = [
    { id: "06", name: "แมวขาวหมวกสตรอว์เบอร์รี", src: "/secretary-avatars/strawberry-kitten.png" },
    { id: "01", name: "กระต่ายสตรอว์เบอร์รี–แครอต" },
    { id: "02", name: "จิ้งจอกส้มแมนดาริน–ถั่วลันเตา" },
    { id: "03", name: "หมีบลูเบอร์รี–บรอกโคลี" },
    { id: "04", name: "ลูกเจี๊ยบข้าวโพด–สับปะรด" },
    { id: "05", name: "แมวมะเขือม่วง–องุ่น" },
] as const;

type Avatar = (typeof avatars)[number];

// ใช้ชื่อไฟล์เดียวกันทั้งหัวแชตและรูปข้างคำตอบ รวมอวาตาร์ที่กำหนดไฟล์เอง
export const secretaryAvatarSrc = (avatar: Avatar) =>
    "src" in avatar ? avatar.src : `/secretary-avatars/${avatar.id}.webp`;

export function useSecretaryAvatar(ownerId?: string) {
    const storageKey = ownerId ? `vzx-secretary-avatar:${ownerId}` : undefined;
    const [avatar, setAvatar] = useState<Avatar>(avatars[0]);

    useEffect(() => {
        if (!storageKey) return;
        try {
            const saved = window.localStorage.getItem(storageKey);
            setAvatar(avatars.find(({ id }) => id === saved) ?? avatars[0]);
        } catch {
            // Avatar selection still works if browser storage is unavailable.
        }
    }, [storageKey]);

    function chooseAvatar(id: string) {
        const next = avatars.find((avatar) => avatar.id === id);
        if (!next) return;
        setAvatar(next);
        if (!storageKey) return;
        try {
            window.localStorage.setItem(storageKey, next.id);
        } catch {
            // Keep this choice for the current page.
        }
    }

    return { avatar, chooseAvatar };
}

export function PersonalMascot({
    avatar,
    onChoose,
    mood,
}: {
    avatar: Avatar;
    onChoose: (id: string) => void;
    mood: "idle" | "thinking" | "happy";
}) {
    const selectId = useId();

    return (
        <div className="flex max-w-full flex-col gap-2">
            <div className={styles.personalScene} data-avatar={avatar.id} data-mood={mood}>
                <span className={styles.shadow} aria-hidden="true" />
                <div className={styles.bounce}>
                    <Image
                        key={avatar.id}
                        src={secretaryAvatarSrc(avatar)}
                        alt={avatar.name}
                        width={128}
                        height={128}
                        unoptimized={!("src" in avatar)}
                        className={styles.personalImage}
                    />
                </div>
                <span className={styles.number} aria-hidden="true">
                    {avatar.id}
                </span>
            </div>
            <label htmlFor={selectId} className="text-xs font-medium text-foreground">
                เลือกอวาตาร์เลขา
            </label>
            <select
                id={selectId}
                value={avatar.id}
                className="max-w-full rounded-lg border border-[#dca8c3] bg-white px-2 py-1.5 text-sm text-[#552a43] focus-visible:outline-2 focus-visible:outline-[#925474]"
                onChange={(event) => onChoose(event.target.value)}
            >
                {avatars.map(({ id, name }) => (
                    <option key={id} value={id}>
                        {id} · {name}
                    </option>
                ))}
            </select>
        </div>
    );
}
