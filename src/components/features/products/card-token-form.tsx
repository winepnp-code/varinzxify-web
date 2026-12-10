"use client";

import { CreditCard } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/label";
import { Modal } from "@/components/ui/overlay";

/**
 * กรอกบัตรแล้วขอ card token จาก Omise.js (โหลดจาก cdn.omise.co — อนุญาตไว้ใน CSP ของ next.config.ts)
 * เลขบัตรส่งตรงไป Omise เท่านั้น ไม่ผ่านเซิร์ฟเวอร์ของร้าน → ได้ tokn_... ส่งต่อให้ API /premium/buy-direct
 * ใช้โดย: premium-buy.tsx (ช่องทาง "บัตร")
 */
export const OMISE_PUBLIC_KEY = process.env.NEXT_PUBLIC_OMISE_PUBLIC_KEY ?? "";

type OmiseJs = {
    setPublicKey: (k: string) => void;
    createToken: (
        type: "card",
        card: Record<string, string>,
        cb: (status: number, res: { id?: string; message?: string }) => void,
    ) => void;
};

let loading: Promise<OmiseJs> | null = null;
function loadOmise(): Promise<OmiseJs> {
    const w = window as unknown as { Omise?: OmiseJs };
    if (w.Omise) return Promise.resolve(w.Omise);
    loading ??= new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdn.omise.co/omise.js";
        s.async = true;
        s.onload = () => (w.Omise ? resolve(w.Omise) : reject(new Error("omise")));
        s.onerror = () => {
            loading = null;
            reject(new Error("omise"));
        };
        document.head.appendChild(s);
    });
    return loading;
}

export default function CardTokenForm({
    open,
    onOpenChange,
    amountLabel,
    onToken,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    amountLabel: string;
    onToken: (token: string) => void;
}) {
    const [card, setCard] = useState({ name: "", number: "", expiry: "", cvc: "" });
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const set = (k: keyof typeof card) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setCard((c) => ({ ...c, [k]: e.target.value }));

    async function submit() {
        setError(null);
        const [mm, yy] = card.expiry.split("/").map((x) => x.trim());
        if (!card.name.trim() || card.number.replace(/\D/g, "").length < 12 || !mm || !yy || card.cvc.length < 3)
            return setError("กรอกข้อมูลบัตรให้ครบ (วันหมดอายุแบบ ดด/ปป)");
        setBusy(true);
        try {
            const omise = await loadOmise();
            omise.setPublicKey(OMISE_PUBLIC_KEY);
            omise.createToken(
                "card",
                {
                    name: card.name.trim(),
                    number: card.number.replace(/\D/g, ""),
                    expiration_month: mm,
                    expiration_year: yy.length === 2 ? `20${yy}` : yy,
                    security_code: card.cvc,
                },
                (status, res) => {
                    setBusy(false);
                    if (status !== 200 || !res.id) return setError(res.message ?? "ตรวจบัตรไม่ผ่าน");
                    setCard({ name: "", number: "", expiry: "", cvc: "" }); // ไม่เก็บเลขบัตรไว้ในหน้า
                    onToken(res.id);
                },
            );
        } catch {
            setBusy(false);
            setError("โหลดระบบชำระบัตรไม่สำเร็จ กรุณาลองใหม่");
        }
    }

    return (
        <Modal
            open={open}
            onOpenChange={onOpenChange}
            title="ชำระด้วยบัตร"
            description={`ยอดชำระ ${amountLabel} · ข้อมูลบัตรส่งตรงไปผู้ให้บริการชำระเงิน ร้านไม่เห็นเลขบัตร`}
            size="sm"
            footer={
                <Button className="w-full" loading={busy} onClick={submit}>
                    {busy ? null : <CreditCard aria-hidden="true" />}
                    ชำระ {amountLabel}
                </Button>
            }
        >
            <div className="flex flex-col gap-3 text-sm">
                <label className="flex flex-col gap-1">
                    ชื่อบนบัตร
                    <Input autoComplete="cc-name" value={card.name} onChange={set("name")} />
                </label>
                <label className="flex flex-col gap-1">
                    เลขบัตร
                    <Input inputMode="numeric" autoComplete="cc-number" maxLength={23} value={card.number} onChange={set("number")} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                        หมดอายุ (ดด/ปป)
                        <Input autoComplete="cc-exp" placeholder="08/29" maxLength={7} value={card.expiry} onChange={set("expiry")} />
                    </label>
                    <label className="flex flex-col gap-1">
                        CVV
                        <Input inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={card.cvc} onChange={set("cvc")} />
                    </label>
                </div>
                <FieldError>{error}</FieldError>
            </div>
        </Modal>
    );
}
