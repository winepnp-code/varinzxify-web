"use client";

import { ArrowRight, CircleHelp } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Popover, Tip } from "@/components/ui/overlay";

function BundleInstructions() {
    return (
        <span className="flex flex-col gap-2 text-sm leading-relaxed">
            <span>ตั้งสินค้านี้เป็นชุด แต่ยังไม่มีฟอนต์เดี่ยวที่ใช้ได้ในชุด อาจยังไม่ได้เลือกหรือฟอนต์เดิมถูกลบไปแล้ว</span>
            <span><strong>ขายเป็นชุด</strong> เลือกฟอนต์เดี่ยวอย่างน้อย 1 ตัว แล้วอัปโหลดไฟล์ขายให้ครบทุกตัว</span>
            <span><strong>ขายตัวเดียว</strong> เอาเครื่องหมายถูกหน้า “สินค้านี้เป็นชุดฟอนต์” ออก</span>
            <span>จากนั้นกด “บันทึกข้อมูลฟอนต์”</span>
        </span>
    );
}

// ใช้ปุ่มเดียวสำหรับชี้เมาส์หรือโฟกัสเพื่ออ่าน และแตะเพื่อเปิดลิงก์ไปยังส่วนชุดฟอนต์
function HelpTrigger({ children, hint, ...props }: ComponentProps<"button"> & { hint: ReactNode }) {
    return (
        <Tip content={hint} className="max-w-72 rounded-xl px-4 py-3 text-left">
            <button {...props} type="button" className="cursor-help rounded-full focus-visible:ring-2 focus-visible:ring-ring">
                <Badge tone="peach">
                    {children}
                    <CircleHelp className="size-3.5" aria-hidden="true" />
                </Badge>
            </button>
        </Tip>
    );
}

export function FontStatusHelp({ id, label, missing, isBundle }: {
    id: string;
    label: string;
    missing: "bundle_fonts" | "file";
    isBundle: boolean;
}) {
    const hint = missing === "bundle_fonts" ? (
        <BundleInstructions />
    ) : isBundle ? (
        "มีฟอนต์ในชุดที่ยังขาดไฟล์ขาย เปิดดูรายชื่อในชุด แล้วอัปโหลดไฟล์ขายในหน้าแก้ไขของฟอนต์เดี่ยวที่ขาด"
    ) : (
        "ลูกค้ายังดาวน์โหลดฟอนต์หลังซื้อไม่ได้ ให้อัปโหลดไฟล์ต้นฉบับในช่อง “ไฟล์ขาย” ไฟล์ตัวอย่างใช้ทดลองพิมพ์เท่านั้น"
    );
    return (
        <Popover label={label} side="top" className="text-sm leading-relaxed" trigger={<HelpTrigger hint={hint}>{label}</HelpTrigger>}>
            {hint}
            <Link
                href={`/admin/fonts/${id}#${isBundle ? "font-bundle" : "font-sale-file"}`}
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
                {isBundle ? "ไปตั้งค่าชุดฟอนต์" : "ไปอัปโหลดไฟล์ขาย"} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
        </Popover>
    );
}
