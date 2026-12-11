import { Check, X } from "lucide-react";
import { z } from "zod";

const minimumLength = 8;
const letter = /[A-Za-z]/;
const digit = /\d/;

export const passwordRule = z
    .string()
    .min(minimumLength, `รหัสผ่านอย่างน้อย ${minimumLength} ตัวอักษร`)
    .regex(letter, "ต้องมีตัวอักษร")
    .regex(digit, "ต้องมีตัวเลข");

export function PasswordStrength({ id, value, compact = false }: { id: string; value: string; compact?: boolean }) {
    const requirements = [
        { label: `อย่างน้อย ${minimumLength} ตัวอักษร`, meets: value.length >= minimumLength },
        { label: "มีตัวอักษรภาษาอังกฤษ", meets: letter.test(value) },
        { label: "มีตัวเลข", meets: digit.test(value) },
        { label: "มีทั้งตัวพิมพ์เล็กและใหญ่ (เสริม)", meets: /[a-z]/.test(value) && /[A-Z]/.test(value) },
        { label: "มีอักขระพิเศษ (เสริม)", meets: /[^\p{L}\p{N}\s]/u.test(value) },
    ];
    const score = requirements.filter(({ meets }) => meets).length;
    const segments = value ? Math.max(1, Math.floor((score * 4) / requirements.length)) : 0;
    const color = segments === 4 ? "bg-success" : segments >= 2 ? "bg-warning" : "bg-destructive";

    return (
        <div id={id} className="space-y-2 text-sm">
            <div
                role="meter"
                aria-label="ความแข็งแรงของรหัสผ่าน"
                aria-valuemin={0}
                aria-valuemax={4}
                aria-valuenow={segments}
                aria-valuetext={segments === 4 ? "ดี" : segments >= 2 ? "ปานกลาง" : value ? "อ่อน" : "ยังไม่ได้กรอก"}
                className="grid grid-cols-4 gap-1"
            >
                {[1, 2, 3, 4].map((segment) => (
                    <span key={segment} className={`h-1 rounded-full ${segment <= segments ? color : "bg-border"}`} />
                ))}
            </div>
            {compact ? (
                <p className="text-xs text-muted-foreground">อย่างน้อย {minimumLength} ตัว · มีตัวอักษรและตัวเลข</p>
            ) : (
                <ul className="space-y-1">
                    {requirements.map(({ label, meets }) => {
                        const Icon = meets ? Check : X;
                        return (
                            <li
                                key={label}
                                className={`flex items-center gap-2 ${meets ? "text-success" : "text-muted-foreground"}`}
                            >
                                <Icon size={14} aria-hidden="true" />
                                <span className="sr-only">{meets ? "ผ่าน " : "ยังไม่ผ่าน "}</span>
                                {label}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
