import type { ComponentProps } from "react";

import { DiscordIcon, FacebookIcon, XIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// โลโก้ Google สีแบรนด์ · ใช้ที่ปุ่มนี้และ admin/auth-providers-editor.tsx
export function GoogleIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
            <path
                fill="#4285f4"
                d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.8-3.5 6.1-8.6 6.1-14.8Z"
            />
            <path
                fill="#34a853"
                d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5a12.2 12.2 0 0 1-18.2-6.5H6v5.2A20 20 0 0 0 24 44Z"
            />
            <path fill="#fbbc05" d="M12.7 27.7a12 12 0 0 1 0-7.4v-5.2H6a20 20 0 0 0 0 17.8l6.7-5.2Z" />
            <path
                fill="#ea4335"
                d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.3 19.3 0 0 0 24 4 20 20 0 0 0 6 15.1l6.7 5.2A12 12 0 0 1 24 12Z"
            />
        </svg>
    );
}

function GithubIcon() {
    return (
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.23.49-2.7-.95-2.7-.95-.36-.92-.89-1.16-.89-1.16-.73-.5.06-.49.06-.49.8.06 1.22.82 1.22.82.72 1.22 1.87.87 2.33.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.58.82-2.14-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.66 7.66 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.14 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.18c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
        </svg>
    );
}

const brands = {
    google: { Icon: GoogleIcon, style: "" },
    facebook: { Icon: FacebookIcon, style: "bg-[#1459bd] text-white hover:bg-[#104c9e]" },
    discord: { Icon: DiscordIcon, style: "bg-[#4752c4] text-white hover:bg-[#3944aa]" },
    github: { Icon: GithubIcon, style: "bg-[#24292f] text-white hover:bg-[#363b41]" },
    x: { Icon: XIcon, style: "" },
} as const;

type SocialButtonProps = Omit<ComponentProps<typeof Button>, "asChild" | "variant"> & {
    brand: keyof typeof brands;
};

export function SocialButton({ brand, className, children, type = "button", ...props }: SocialButtonProps) {
    const { Icon, style } = brands[brand];
    return (
        <Button type={type} variant={style ? "default" : "outline"} className={cn(style, className)} {...props}>
            <Icon aria-hidden="true" />
            {children}
        </Button>
    );
}

type SocialLinkProps = ComponentProps<"a"> & { brand: keyof typeof brands; href: string };

export function SocialLink({ brand, className, children, target, rel, ...props }: SocialLinkProps) {
    const { Icon, style } = brands[brand];
    return (
        <Button asChild variant={style ? "default" : "outline"} className={cn(style, className)}>
            <a target={target} rel={target === "_blank" ? cn("noopener noreferrer", rel) : rel} {...props}>
                <Icon aria-hidden="true" />
                {children}
            </a>
        </Button>
    );
}
