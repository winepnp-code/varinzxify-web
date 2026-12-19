"use client";

import { useEffect, useId, useRef, useState } from "react";

import {
    changeEvent,
    chooseMember,
    crew,
    customerKey,
    mountPlush,
    type Member,
} from "../../../../assistant-widget/plush";
import "../../../../assistant-widget/plush.css";

import { scarlet } from "./scarlet";
import { mountScarletRig } from "./scarlet-rig";

// รายชื่อที่เลือกได้: บัญชีเจ้าของตัวพิเศษ (vip) ได้เพิ่ม 1 ตัว ← scarlet.ts
function membersFor(vip: boolean): Member[] {
    return vip ? [...crew, scarlet] : crew;
}

// แชตลูกค้าและปุ่มลอยจำตัวเดียวกัน เลขาหลังบ้านจำแยกตามบัญชี
export function useSecretaryAvatar(ownerId?: string, vip = false) {
    const key = ownerId ? `vzx-secretary-avatar:${ownerId}` : customerKey;
    const [avatar, setAvatar] = useState<Member>(crew[0]!);
    useEffect(() => {
        // หา id จากรายการที่บัญชีนี้มีสิทธิ์เท่านั้น: ใครแก้ localStorage เป็น scarlet เองจะได้ตัวแรกแทน
        const pick = (id: string | null) => membersFor(vip).find((member) => member.id === id) ?? crew[0]!;
        try {
            setAvatar(pick(localStorage.getItem(key)));
        } catch {
            setAvatar(crew[0]!);
        }
        const sync = (event: Event) => {
            const detail = (event as CustomEvent).detail;
            if (detail?.key === key) setAvatar(pick(detail.id));
        };
        window.addEventListener(changeEvent, sync);
        return () => window.removeEventListener(changeEvent, sync);
    }, [key, vip]);
    return {
        avatar,
        members: membersFor(vip),
        chooseAvatar: (id: string) => {
            const member = membersFor(vip).find((m) => m.id === id);
            if (member) chooseMember(key, member);
        },
    };
}

export function PersonalMascot({
    avatar,
    members = crew,
    onChoose,
    mood,
    onChat,
}: {
    avatar: Member;
    members?: Member[];
    onChoose: (id: string) => void;
    mood: "idle" | "thinking" | "happy";
    onChat: () => void;
}) {
    const selectId = useId();
    const button = useRef<HTMLButtonElement>(null);
    const pet = useRef<ReturnType<typeof mountPlush> | null>(null);
    const focusChat = useRef(onChat);
    useEffect(() => {
        focusChat.current = onChat;
    }, [onChat]);
    useEffect(() => {
        // ตัวพิเศษวาดด้วย mesh (โบกมือตามเมาส์ ขาถ่ายน้ำหนัก) ← scarlet-rig.ts
        const instance = mountPlush(button.current!, avatar, {
            open: () => focusChat.current(),
            body: avatar.vip ? mountScarletRig : undefined,
        });
        pet.current = instance;
        return () => instance.destroy();
    }, [avatar]);
    useEffect(() => {
        pet.current?.setMood(mood);
    }, [avatar, mood]);

    return (
        <div className="flex min-w-0 max-w-full flex-col items-center gap-1.5">
            <button type="button" ref={button} aria-label={`คุยกับ${avatar.name}`} className={avatar.vip ? "vz-plush w-36 sm:w-44" : "vz-plush w-28 sm:w-32"} />
            <label htmlFor={selectId} className="text-xs font-medium text-foreground">
                เลือกอวาตาร์เลขา
            </label>
            <select
                id={selectId}
                value={avatar.id}
                className="max-w-full rounded-xl border border-border bg-card px-2 py-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                onChange={(event) => onChoose(event.target.value)}
            >
                {members.map(({ id, name, fx, vip }) => (
                    <option key={id} value={id}>
                        {fx[0]} {name}
                        {vip ? " (ตัวพิเศษของคุณ)" : ""}
                    </option>
                ))}
            </select>
        </div>
    );
}
