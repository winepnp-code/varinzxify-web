"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { getSiteUpdates, markAllSiteUpdatesRead, markSiteUpdateRead } from "@/app/actions/site-updates";
import { Popover } from "@/components/ui/overlay";

type Snapshot = Awaited<ReturnType<typeof getSiteUpdates>>;
type SiteUpdate = Snapshot["items"][number];

const STORAGE_KEY = "vzx:site-updates:read:v1";
const KIND_LABEL: Record<SiteUpdate["kind"], string> = {
    restock: "เติมสต็อก",
    important: "ประกาศสำคัญ",
    update: "อัปเดตเว็บ",
};

function readGuestState(): { ids: Set<string>; failed: boolean } {
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
        const ids = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
        return { ids: new Set(ids.slice(-200)), failed: false };
    } catch {
        return { ids: new Set(), failed: true };
    }
}

function saveGuestState(ids: Set<string>): boolean {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids].slice(-200)));
        return true;
    } catch {
        return false;
    }
}

function formatCreatedAt(value: string) {
    return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

/** bottom = ปุ่มในแถบล่างมือถือ (mobile-bottom-nav.tsx แบบ market) มีป้ายชื่อใต้ไอคอน */
export function SiteUpdateBell({ isAuthenticated, bottom = false }: { isAuthenticated: boolean; bottom?: boolean }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
    const [guestRead, setGuestRead] = useState<Set<string>>(() => new Set());
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const refresh = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            setSnapshot(await getSiteUpdates());
        } catch {
            setError("โหลดการแจ้งเตือนไม่สำเร็จ กรุณาลองใหม่");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            const state = readGuestState();
            setGuestRead(state.ids);
            if (state.failed) setError("อุปกรณ์นี้ไม่สามารถบันทึกสถานะการอ่านได้");
        }
        void refresh();

        const refreshWhenVisible = () => {
            if (document.visibilityState === "visible") void refresh();
        };
        const interval = window.setInterval(refreshWhenVisible, 60_000);
        window.addEventListener("focus", refreshWhenVisible);
        document.addEventListener("visibilitychange", refreshWhenVisible);
        return () => {
            window.clearInterval(interval);
            window.removeEventListener("focus", refreshWhenVisible);
            document.removeEventListener("visibilitychange", refreshWhenVisible);
        };
    }, [isAuthenticated, refresh]);

    const unreadCount =
        snapshot?.items.filter((item) => (isAuthenticated ? item.read_at === null : !guestRead.has(item.id))).length ??
        0;

    async function markRead(id: string) {
        if (isAuthenticated) {
            const result = await markSiteUpdateRead(id);
            setSnapshot((current) =>
                current
                    ? {
                          ...current,
                          items: current.items.map((item) =>
                              item.id === id ? { ...item, read_at: result.read_at } : item,
                          ),
                      }
                    : current,
            );
            return;
        }

        const next = new Set(guestRead);
        next.add(id);
        setGuestRead(next);
        if (!saveGuestState(next)) setError("อุปกรณ์นี้ไม่สามารถบันทึกสถานะการอ่านได้");
    }

    async function openUpdate(item: SiteUpdate) {
        setError("");
        try {
            await markRead(item.id);
        } catch {
            setError("บันทึกสถานะการอ่านไม่สำเร็จ กรุณาลองใหม่");
            return;
        }
        setOpen(false);
        if (!item.link) return;
        if (item.link.startsWith("/") && !item.link.startsWith("//")) router.push(item.link);
        else if (item.link.startsWith("https://")) window.location.assign(item.link);
    }

    async function markAllRead() {
        if (!snapshot || unreadCount === 0) return;
        setBusy(true);
        setError("");
        try {
            if (isAuthenticated) {
                await markAllSiteUpdatesRead();
                const readAt = new Date().toISOString();
                setSnapshot((current) =>
                    current
                        ? { ...current, items: current.items.map((item) => ({ ...item, read_at: readAt })) }
                        : current,
                );
            } else {
                const next = new Set(guestRead);
                for (const item of snapshot.items) next.add(item.id);
                setGuestRead(next);
                if (!saveGuestState(next)) setError("อุปกรณ์นี้ไม่สามารถบันทึกสถานะการอ่านได้");
            }
        } catch {
            setError("ทำเครื่องหมายอ่านทั้งหมดไม่สำเร็จ กรุณาลองใหม่");
        } finally {
            setBusy(false);
        }
    }

    return (
        <Popover
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (next) void refresh();
            }}
            label="การแจ้งเตือนเว็บไซต์"
            align="end"
            className="w-[min(24rem,calc(100vw-1.5rem))] p-0"
            trigger={
                <button
                    type="button"
                    className={
                        bottom
                            ? "relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] text-foreground hover:bg-muted"
                            : "relative grid size-11 place-items-center rounded-full transition hover:bg-muted"
                    }
                    aria-label={`การแจ้งเตือน${unreadCount ? ` มีใหม่ ${unreadCount} รายการ` : ""}`}
                >
                    <Bell className="size-5" aria-hidden="true" />
                    {bottom && "แจ้งเตือน"}
                    {unreadCount > 0 && (
                        <span
                            className={
                                "absolute top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-4 text-primary-foreground " +
                                (bottom ? "right-[22%]" : "right-0.5")
                            }
                        >
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </button>
            }
        >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                    <h2 className="font-semibold">ข่าวสารจากเว็บไซต์</h2>
                    <p className="text-xs text-muted-foreground">เติมสต็อก ประกาศสำคัญ และอัปเดตเว็บ</p>
                </div>
                {unreadCount > 0 && (
                    <button
                        type="button"
                        onClick={() => void markAllRead()}
                        disabled={busy}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-primary hover:bg-primary/10 disabled:opacity-50"
                    >
                        <CheckCheck className="size-3.5" aria-hidden="true" />
                        อ่านทั้งหมด
                    </button>
                )}
            </div>
            {error && (
                <p role="alert" className="px-4 pt-3 text-xs text-destructive">
                    {error}
                </p>
            )}
            <div className="max-h-[min(60vh,28rem)] overflow-y-auto p-2">
                {loading && !snapshot ? (
                    <p className="px-3 py-8 text-center text-sm text-muted-foreground">กำลังโหลด...</p>
                ) : snapshot?.items.length ? (
                    <ul className="space-y-1">
                        {snapshot.items.map((item) => {
                            const unread = isAuthenticated ? item.read_at === null : !guestRead.has(item.id);
                            return (
                                <li key={item.id}>
                                    <button
                                        type="button"
                                        onClick={() => void openUpdate(item)}
                                        className="flex w-full gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-muted"
                                    >
                                        <span
                                            className={`mt-1.5 size-2 shrink-0 rounded-full ${unread ? "bg-primary" : "bg-transparent"}`}
                                            aria-hidden="true"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-2">
                                                <span className="truncate text-sm font-medium">{item.title}</span>
                                                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                                                    {KIND_LABEL[item.kind]}
                                                </span>
                                            </span>
                                            {item.body && (
                                                <span className="mt-1 block whitespace-pre-wrap text-xs text-muted-foreground">
                                                    {item.body}
                                                </span>
                                            )}
                                            <time
                                                dateTime={item.created_at}
                                                className="mt-1.5 block text-[10px] text-muted-foreground"
                                            >
                                                {formatCreatedAt(item.created_at)}
                                            </time>
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="px-3 py-8 text-center text-sm text-muted-foreground">ยังไม่มีข่าวสารใหม่</p>
                )}
            </div>
        </Popover>
    );
}
