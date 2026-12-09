"use client";

import { ChevronDown, Search } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { AppIcon, ICON_NAMES } from "@/components/ui/app-icon";
import { cn } from "@/lib/utils";

/** เลือกไอคอนจากชุดที่มีให้ (ค้นหาได้) — ส่งค่าเป็นชื่อไอคอน และมี hidden input สำหรับฟอร์ม */
export default function IconPicker({
    value,
    onChange,
    name,
    label = "ไอคอน",
}: {
    value: string | null | undefined;
    onChange?: (v: string) => void;
    name?: string;
    label?: string;
}) {
    const [current, setCurrent] = useState(value ?? "");
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState("");
    const id = useId();
    const list = useMemo(() => ICON_NAMES.filter((n) => n.includes(q.trim().toLowerCase())), [q]);
    const pick = (n: string) => {
        setCurrent(n);
        onChange?.(n);
        setOpen(false);
    };
    return (
        <div className="relative">
            {name && <input type="hidden" name={name} value={current} />}
            <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                aria-label={`${label}: ${current || "ยังไม่เลือก"}`}
                onClick={() => setOpen((o) => !o)}
                className="flex h-12 w-full items-center gap-2 rounded-md border border-input bg-card px-3 text-sm"
            >
                <span className="grid size-8 place-items-center rounded-md bg-muted">
                    <AppIcon name={current} className="size-5" />
                </span>
                <span className="flex-1 truncate text-left text-muted-foreground">{current || "เลือกไอคอน"}</span>
                <ChevronDown className="size-4" aria-hidden="true" />
            </button>
            {open && (
                <div
                    id={id}
                    className="absolute z-30 mt-1 w-full min-w-72 rounded-xl border border-border bg-popover p-3 shadow-lg"
                >
                    <label className="mb-2 flex items-center gap-2 rounded-md border border-input px-2">
                        <Search className="size-4 text-muted-foreground" aria-hidden="true" />
                        <input
                            autoFocus
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="ค้นหา เช่น line, gift"
                            className="h-9 w-full bg-transparent text-sm outline-none"
                            aria-label="ค้นหาไอคอน"
                        />
                    </label>
                    <div className="grid max-h-60 grid-cols-6 gap-1 overflow-y-auto">
                        {list.map((n) => (
                            <button
                                key={n}
                                type="button"
                                title={n}
                                aria-label={n}
                                aria-pressed={n === current}
                                onClick={() => pick(n)}
                                className={cn(
                                    "grid aspect-square place-items-center rounded-md hover:bg-muted",
                                    n === current && "bg-primary/15 text-primary ring-1 ring-primary",
                                )}
                            >
                                <AppIcon name={n} className="size-5" />
                            </button>
                        ))}
                        {list.length === 0 && (
                            <p className="col-span-6 py-4 text-center text-xs text-muted-foreground">ไม่พบไอคอน</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
