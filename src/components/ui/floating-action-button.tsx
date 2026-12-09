"use client";

import { Plus, X } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FloatingAction = {
    id: string;
    label: string;
    icon: ReactNode;
    onSelect: () => void;
};

export function FloatingActionButton({
    label = "เปิดเมนูคำสั่ง",
    actions,
    mainAction,
    className,
}: {
    label?: string;
    actions: FloatingAction[];
    mainAction?: Omit<FloatingAction, "id">;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const activeMain = open ? mainAction : undefined;

    function close() {
        setOpen(false);
        trigger.current?.focus();
    }

    function select(action: Pick<FloatingAction, "onSelect">) {
        close();
        action.onSelect();
    }

    return (
        <div
            className={cn(
                "fixed end-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-40 flex flex-col-reverse items-end gap-2",
                className,
            )}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
            onKeyDown={(event) => {
                if (event.key !== "Escape" || !open) return;
                event.stopPropagation();
                close();
            }}
        >
            <div className="flex items-center gap-2">
                {activeMain && (
                    <span className="rounded-full bg-card px-3 py-1 text-sm text-card-foreground shadow-sm">
                        {activeMain.label}
                    </span>
                )}
                <Button
                    ref={trigger}
                    type="button"
                    size="icon"
                    variant={activeMain ? "soft" : "default"}
                    className="size-13 shadow-lg [&_svg]:size-5"
                    aria-label={activeMain?.label ?? (open ? "ปิดเมนูคำสั่ง" : label)}
                    aria-expanded={activeMain ? undefined : open}
                    aria-controls={activeMain ? undefined : panelId}
                    onClick={() => {
                        if (activeMain) select(activeMain);
                        else setOpen(!open);
                    }}
                >
                    {activeMain ? activeMain.icon : open ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
                </Button>
            </div>
            <div id={panelId} hidden={!open}>
                <div className="flex flex-col-reverse items-end gap-2">
                    {mainAction && (
                        <Button type="button" size="icon" variant="outline" aria-label="ปิดเมนูคำสั่ง" onClick={close}>
                            <X aria-hidden="true" />
                        </Button>
                    )}
                    {actions.map((action) => (
                        <Button key={action.id} type="button" variant="outline" onClick={() => select(action)}>
                            {action.label}
                            {action.icon}
                        </Button>
                    ))}
                </div>
            </div>
        </div>
    );
}
