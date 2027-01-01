"use client";

import { useSitePath } from "@/lib/use-site-path";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useUi } from "@/components/ui/ui-provider";

/**
 * แถบโหลดบางๆ บนสุดของจอตอนเปลี่ยนหน้า (สีไล่ตามธีม)
 * - ติดตั้งใน app/providers.tsx (ทั้งหน้าร้านและหลังบ้าน)
 * - เปิด/ปิดได้ที่หลังบ้าน /admin/settings/ui (route_progress)
 * - เริ่มวิ่ง: เมื่อกดลิงก์ภายในเว็บที่ไปหน้าอื่น
 * - จบ: เมื่อที่อยู่หน้า (pathname / query) เปลี่ยนแล้ว
 * - หน้าตา: .vz-route-progress ใน overlay.css
 */
export function RouteProgress() {
    const { route_progress } = useUi();
    const pathname = useSitePath();
    const search = useSearchParams();
    const [state, setState] = useState<"idle" | "loading" | "done">("idle");
    const safety = useRef<ReturnType<typeof setTimeout>>(undefined);

    // ดักการคลิกลิงก์ทั้งหน้า (รวมลิงก์จาก <Link> ของ Next)
    useEffect(() => {
        if (!route_progress) return;
        const onClick = (e: MouseEvent) => {
            // กดพร้อม Ctrl/Cmd/Shift = เปิดแท็บใหม่ → ไม่ต้องแสดง
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = (e.target as Element | null)?.closest?.("a");
            if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
            const to = new URL(a.href, location.href);
            if (to.origin !== location.origin) return;
            // ลิงก์ไปหน้าเดิม หรือแค่เลื่อนไปจุด #... ในหน้าเดิม = ไม่โหลดหน้าใหม่
            if (to.pathname === location.pathname && to.search === location.search) return;
            setState("loading");
            // กันค้าง: ถ้า 12 วินาทียังไม่เปลี่ยนหน้า ให้จบเอง
            clearTimeout(safety.current);
            safety.current = setTimeout(() => setState("done"), 12_000);
        };
        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, [route_progress]);

    // ที่อยู่หน้าเปลี่ยน = โหลดเสร็จ → เติมเต็มแล้วจางหาย
    useEffect(() => {
        clearTimeout(safety.current);
        setState((s) => (s === "loading" ? "done" : s));
    }, [pathname, search]);

    useEffect(() => {
        if (state !== "done") return;
        const t = setTimeout(() => setState("idle"), 450);
        return () => clearTimeout(t);
    }, [state]);

    if (!route_progress || state === "idle") return null;
    return <div aria-hidden="true" className="vz-route-progress" data-state={state} />;
}
