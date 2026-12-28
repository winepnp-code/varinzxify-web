import { CopyButton } from "@/components/ui/copy-button";

/** URL ที่ต้องนำไปใส่ในเว็บผู้ให้บริการ + ปุ่มคัดลอก (การ์ดคีย์ในหน้า /admin/money) */
export default function UrlRow({ label, url }: { label: string; url: string }) {
    return (
        <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
            <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm break-all">{url}</p>
            </div>
            <CopyButton text={url} label={`คัดลอก ${label}`} done={`คัดลอก ${label} แล้ว`} variant="outline" />
        </div>
    );
}
