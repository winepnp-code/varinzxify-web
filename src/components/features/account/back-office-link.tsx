import { ChevronRight, LayoutDashboard } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

/** ทางเข้าหลังบ้านสำหรับทีมงาน ใช้ร่วมกันในแผงและแถบเมนูบัญชี */
export function BackOfficeLink({ onClick }: { onClick?: () => void }) {
    return (
        <Button asChild className="w-full justify-start rounded-xl px-3 text-sm font-semibold">
            <Link href="/admin" onClick={onClick}>
                <LayoutDashboard aria-hidden="true" />
                จัดการหลังบ้าน
                <ChevronRight className="ml-auto" aria-hidden="true" />
            </Link>
        </Button>
    );
}
