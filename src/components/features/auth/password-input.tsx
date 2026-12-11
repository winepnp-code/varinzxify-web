"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function PasswordInput(props: Omit<React.ComponentProps<typeof Input>, "type">) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <Input {...props} type={visible ? "text" : "password"} className={cn("pr-12", props.className)} />
            <button
                type="button"
                aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                aria-pressed={visible}
                onClick={() => setVisible((current) => !current)}
                className="absolute inset-y-0 right-1 grid size-10 place-items-center text-muted-foreground hover:text-foreground"
            >
                {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
        </div>
    );
}
