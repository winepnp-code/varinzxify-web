"use client";

import { useEffect, useId, useRef, useState } from "react";

import {
    changeEvent,
    chooseMember,
    crew,
    customerKey,
    findMember,
    mountPlush,
    readMember,
    type Member,
} from "../../../../assistant-widget/plush";
import "../../../../assistant-widget/plush.css";

// แชตลูกค้าและปุ่มลอยจำตัวเดียวกัน เลขาหลังบ้านจำแยกตามบัญชี
export function useSecretaryAvatar(ownerId?: string) {
    const key = ownerId ? `vzx-secretary-avatar:${ownerId}` : customerKey;
    const [avatar, setAvatar] = useState(crew[0]!);
    useEffect(() => {
        setAvatar(readMember(key));
        const sync = (event: Event) => {
            const detail = (event as CustomEvent).detail;
            if (detail?.key === key) setAvatar(findMember(detail.id));
        };
        window.addEventListener(changeEvent, sync);
        return () => window.removeEventListener(changeEvent, sync);
    }, [key]);
    return { avatar, chooseAvatar: (id: string) => chooseMember(key, findMember(id)) };
}

export function PersonalMascot({
    avatar,
    onChoose,
    mood,
    onChat,
}: {
    avatar: Member;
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
        const instance = mountPlush(button.current!, avatar, { open: () => focusChat.current() });
        pet.current = instance;
        return () => instance.destroy();
    }, [avatar]);
    useEffect(() => {
        pet.current?.setMood(mood);
    }, [avatar, mood]);

    return (
        <div className="flex min-w-0 max-w-full flex-col items-center gap-1.5">
            <button type="button" ref={button} aria-label={`คุยกับ${avatar.name}`} className="vz-plush w-28 sm:w-32" />
            <label htmlFor={selectId} className="text-xs font-medium text-foreground">
                เลือกอวาตาร์เลขา
            </label>
            <select
                id={selectId}
                value={avatar.id}
                className="max-w-full rounded-xl border border-border bg-card px-2 py-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                onChange={(event) => onChoose(event.target.value)}
            >
                {crew.map(({ id, name, fx }) => (
                    <option key={id} value={id}>
                        {fx[0]} {name}
                    </option>
                ))}
            </select>
        </div>
    );
}
