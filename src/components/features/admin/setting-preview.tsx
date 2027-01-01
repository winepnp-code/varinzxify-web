import Image from "next/image";

import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators/money";

import { AdminPreview, PreviewRows } from "./admin-preview";

export type HomePreviewContext = {
    visible: boolean;
    title?: string | null;
    subtitle?: string | null;
    redirectLabel?: string;
    buttonTarget?: string | null;
};

const SORT_LABELS: Record<string, string> = {
    popular: "ยอดนิยม",
    newest: "ล่าสุด",
    price_asc: "ราคาต่ำไปสูง",
    price_desc: "ราคาสูงไปต่ำ",
    rating: "คะแนนรีวิว",
};

export default function SettingPreview({
    settingKey,
    values,
    labels,
    home,
}: {
    settingKey: string;
    values: Record<string, unknown>;
    labels: Record<string, string>;
    home?: HomePreviewContext;
}) {
    const text = (key: string, fallback = "") => String(values[key] ?? "").trim() || fallback;
    const on = (key: string) => values[key] === true;
    let body;
    switch (settingKey) {
        case "home_text":
            body = (
                <>
                    {home?.redirectLabel && (
                        <p className="rounded-lg bg-muted p-2 text-sm">หน้าแรกปัจจุบันพาไปที่ {home.redirectLabel}</p>
                    )}
                    {home?.visible === false && (
                        <p className="rounded-lg bg-muted p-2 text-sm">ส่วนแบนเนอร์หลักปิดอยู่ในหน้าจัดลำดับหน้าแรก</p>
                    )}
                    {(home?.title != null || home?.subtitle != null) && (
                        <div className="space-y-2 rounded-lg bg-card p-3 text-sm">
                            <p className="text-muted-foreground">
                                ข้อความจากแบนเนอร์มีลำดับก่อน ค่าร่างช่องที่ถูกทับจะใช้เมื่อแบนเนอร์เว้นช่องนั้นว่าง
                            </p>
                            <PreviewRows
                                rows={[
                                    ...(home?.title != null
                                        ? [{ label: "หัวข้อหลักสำรอง", value: text("hero_title", "—") }]
                                        : []),
                                    ...(home?.subtitle != null
                                        ? [{ label: "ข้อความรองสำรอง", value: text("hero_subtitle", "—") }]
                                        : []),
                                ]}
                            />
                        </div>
                    )}
                    <div className="space-y-3 rounded-2xl bg-pastel-pink p-5 text-foreground">
                        <h3 className="break-words font-display text-3xl">
                            {home?.title ?? text("hero_title", "หัวข้อหลัก")}
                        </h3>
                        <p className="whitespace-pre-wrap break-words text-muted-foreground">
                            {home?.subtitle ?? text("hero_subtitle", "ข้อความรอง")}
                        </p>
                        <span className="inline-flex rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">
                            เลือกซื้อเลย
                        </span>
                        <p className="break-all text-xs text-muted-foreground">
                            กดแล้วไปที่ {home?.buttonTarget || "/products"}
                        </p>
                    </div>
                </>
            );
            break;
        case "store": {
            const logo = publicImageUrl(text("logo_path"));
            const favicon = publicImageUrl(text("favicon_path"));
            body = (
                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    <div className="flex items-center gap-2 bg-muted px-3 py-2 text-xs">
                        {favicon && <Image src={favicon} width={16} height={16} unoptimized alt="" />}
                        <span className="truncate">
                            {text("name", "ชื่อร้าน")} — {text("tagline", "คำโปรย")}
                        </span>
                    </div>
                    <div className="flex min-w-0 items-center gap-3 p-4">
                        {logo && (
                            <Image
                                src={logo}
                                width={40}
                                height={40}
                                unoptimized
                                alt=""
                                className="size-10 rounded-md object-contain"
                            />
                        )}
                        <div className="min-w-0">
                            <h3 className="break-words font-display text-xl">{text("name", "ชื่อร้าน")}</h3>
                            <p className="break-words text-sm text-muted-foreground">{text("tagline")}</p>
                        </div>
                    </div>
                </div>
            );
            break;
        }
        case "maintenance":
            body = (
                <>
                    <p className="text-sm">
                        {on("enabled")
                            ? "ผลของร่าง · เปิดหน้าปิดปรับปรุงให้ลูกค้า"
                            : on("orders_paused")
                              ? "ผลของร่าง · ให้ดูสินค้าได้และพักการสั่งซื้อ"
                              : "ผลของร่าง · ร้านเปิดและรับคำสั่งซื้อตามปกติ"}
                    </p>
                    {on("enabled") ? (
                        <div className="space-y-2 rounded-xl bg-muted p-4">
                            <h3 className="font-display text-xl">ปิดปรับปรุงชั่วคราว</h3>
                            <p className="whitespace-pre-wrap break-words text-sm">{text("message")}</p>
                        </div>
                    ) : on("orders_paused") ? (
                        <p className="break-words rounded-xl bg-warning/15 px-4 py-2 text-center text-sm font-medium text-warning">
                            {text("orders_message")}
                        </p>
                    ) : null}
                </>
            );
            break;
        case "legal":
            body = (
                <div className="grid gap-2">
                    {(["terms_md", "privacy_md"] as const).map((key) => (
                        <details
                            key={key}
                            className="rounded-lg border border-border bg-card p-3"
                            open={key === "terms_md"}
                        >
                            <summary className="cursor-pointer font-medium">
                                {key === "terms_md" ? "ข้อกำหนดการใช้งาน" : "นโยบายความเป็นส่วนตัว"}
                            </summary>
                            <p className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words text-sm">
                                {text(key, "พิมพ์ข้อความเพื่อดูตัวอย่าง")}
                            </p>
                        </details>
                    ))}
                </div>
            );
            break;
        case "stock_push":
            body = (
                <>
                    <p className="text-sm">
                        {on("enabled")
                            ? `ตัวอย่างส่วนแนะนำ · สูงสุด ${text("max_items", "8")} สินค้า · ขั้นต่ำ ${text("min_units", "1")} ชิ้น`
                            : "ซ่อนส่วนแนะนำบนหน้าร้าน"}
                    </p>
                    {on("enabled") && (
                        <div className="space-y-2 rounded-2xl border border-border bg-card shadow-sm p-4">
                            <h3 className="break-words font-display text-xl">{text("title", "หัวข้อส่วนแนะนำ")}</h3>
                            <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                                {text("subtitle")}
                            </p>
                            <span className="inline-block max-w-full break-words rounded-full bg-secondary px-3 py-1 text-xs">
                                {text("badge", "ป้ายบนสินค้า")}
                            </span>
                            <p className="text-xs text-muted-foreground">
                                ส่วนลดที่ตั้ง {text("discount_percent", "0")}% ราคาจริงขึ้นกับต้นทุนและเงื่อนไขของสินค้า
                            </p>
                        </div>
                    )}
                </>
            );
            break;
        case "product_display":
            body = (
                <div className="space-y-3 rounded-2xl border border-border bg-card shadow-sm p-4 text-sm">
                    <h3 className="font-display text-xl">สินค้าทั้งหมด</h3>
                    <p>
                        เรียงแบบ {SORT_LABELS[text("default_sort")] ?? "ยอดนิยม"} · {text("page_size", "24")} สินค้าต่อหน้า
                    </p>
                    <div className="rounded-lg bg-muted p-3">
                        <p className="font-medium">แพ็กเกจตัวอย่าง</p>
                        {on("show_stock") && <p className="text-muted-foreground">เหลือ 5 ชิ้น</p>}
                        {on("show_sold") && <p className="text-muted-foreground">ขายแล้ว 24</p>}
                    </div>
                </div>
            );
            break;
        case "tax":
            body = (
                <div className="space-y-3 rounded-2xl border border-border bg-card shadow-sm p-4">
                    <h3 className="font-display text-xl">ตัวอย่างใบกำกับภาษี</h3>
                    <PreviewRows
                        rows={[
                            { label: "เลขที่ตัวอย่าง", value: `${text("prefix")}0001` },
                            { label: "ผู้ขาย", value: text("seller_name", "ชื่อผู้ขาย") },
                            { label: "เลขผู้เสียภาษี", value: text("seller_tax_id", "—") },
                            { label: "สาขา", value: text("seller_branch", "—") },
                            { label: "ที่อยู่", value: text("seller_address", "—") },
                            { label: "โทร", value: text("seller_phone", "—") },
                            { label: "อีเมล", value: text("seller_email", "—") },
                            {
                                label: "ภาษี",
                                value: on("vat_registered") ? `VAT ${text("vat_rate", "0")}%` : "ยังไม่เปิด VAT",
                            },
                            {
                                label: "เงื่อนไขขอเอกสาร",
                                value: `${on("same_month_only") ? "ภายในเดือนที่จ่าย" : `ภายใน ${text("request_days")} วัน`} · บริษัท ออกทันทีตั้งแต่ ${formatTHB(Number(text("min_topup_satang", "0")))}`,
                            },
                        ]}
                    />
                </div>
            );
            break;
        case "slip_verify":
            body = (
                <div className="space-y-2 rounded-2xl border border-border bg-card shadow-sm p-4 text-sm">
                    <h3 className="font-display text-xl">ผลหลังลูกค้าแนบสลิป</h3>
                    <p>{text("provider") === "none" ? "ส่งรายการให้ทีมงานตรวจ" : `ส่งตรวจด้วย ${text("provider")}`}</p>
                    {text("provider") !== "none" && (
                        <p>{on("auto_approve") ? "ผ่านทุกเงื่อนไขแล้วอนุมัติอัตโนมัติ" : "ทีมงานตรวจและยืนยันผลก่อนอนุมัติ"}</p>
                    )}
                    <p className="text-muted-foreground">อายุสลิปที่กำหนด {text("max_age_minutes", "—")} นาที</p>
                </div>
            );
            break;
        case "referral": {
            // กำไรขั้นต่ำที่เหลือต่อเพื่อน 1 คน เมื่อซื้อครบพอดีด้วยสินค้ากำไรต่ำสุดที่ยอมนับ (VAT 7% ในราคาขาย เผื่อกรณีไม่มีภาษีซื้อ)
            const spend = Number(text("min_spend_baht", "0"));
            const reward = Number(text("referrer_baht", "0")) + Number(text("friend_baht", "0"));
            const profit = (spend * Number(text("min_margin_percent", "0"))) / 100;
            const vat = (spend * 7) / 107;
            const left = profit - vat - reward;
            const baht = (n: number) => formatTHB(Math.round(n * 100));
            body = (
                <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-sm shadow-sm">
                    <h3 className="font-display text-xl">เพื่อน 1 คน ร้านเหลือเท่าไร</h3>
                    <p className="text-muted-foreground">คิดจากกรณีที่กำไรน้อยที่สุด เมื่อเพื่อนซื้อครบพอดี</p>
                    <PreviewRows
                        rows={[
                            { label: "ยอดที่เพื่อนซื้อ", value: baht(spend) },
                            { label: "กำไรอย่างน้อย", value: baht(profit) },
                            { label: "หัก VAT 7%", value: `-${baht(vat)}` },
                            { label: "หักรางวัล 2 ฝั่ง", value: `-${baht(reward)}` },
                        ]}
                    />
                    <p className={left >= 0 ? "font-medium text-success" : "font-medium text-destructive"}>
                        {left >= 0
                            ? `ร้านยังเหลืออย่างน้อย ${baht(left)}`
                            : `ร้านอาจขาดทุน ${baht(-left)} ลดรางวัล หรือเพิ่มยอดซื้อ/เกณฑ์กำไร`}
                    </p>
                </div>
            );
            break;
        }
        case "star_rules": {
            const step = Number(text("satang_per_star", "0"));
            body = (
                <div className="space-y-2 rounded-2xl border border-border bg-card shadow-sm p-4 text-sm">
                    <h3 className="font-display text-xl">การ์ดสะสมดาว</h3>
                    <p>{step > 0 ? `ยอดซื้อที่เข้าเงื่อนไข ${formatTHB(step)} ได้ 1 ดาว` : "กรอกยอดที่ใช้แลก 1 ดาว"}</p>
                    <PreviewRows
                        rows={["expire_days", "review_stars", "card_slots"].map((key) => ({
                            label: labels[key] ?? key,
                            value: text(key, "—"),
                        }))}
                    />
                </div>
            );
            break;
        }
        case "mail_codes": {
            const providers = ["netflix", "disney_plus", "trueid", "chatgpt", "hbo_max", "prime_video"].filter(on);
            body = (
                <div className="space-y-2 rounded-2xl border border-border bg-card shadow-sm p-4 text-sm">
                    <h3 className="font-display text-xl">รับรหัสยืนยันจากอีเมล</h3>
                    <p>
                        {on("enabled")
                            ? on("public_access")
                                ? "เปิดหน้าค้นหาแบบสาธารณะตามโดเมนที่ตั้ง"
                                : "เปิดให้ลูกค้าที่ได้รับสิทธิ์เข้าถึงหลังเข้าสู่ระบบ"
                            : "ซ่อนหน้ารับรหัส"}
                    </p>
                    {on("enabled") && (
                        <PreviewRows
                            rows={[
                                {
                                    label: "บริการที่เลือกได้",
                                    value: providers.map((key) => labels[key]).join(", ") || "ยังไม่ได้เปิดบริการ",
                                },
                                { label: "ช่วงเวลาค้นหา", value: `${text("window_minutes")} นาที` },
                                ...(on("public_access") ? [{ label: "โดเมน", value: text("email_domains", "—") }] : []),
                            ]}
                        />
                    )}
                </div>
            );
            break;
        }
        default:
            body = (
                <PreviewRows
                    rows={Object.entries(labels).map(([key, label]) => ({
                        label,
                        value: typeof values[key] === "boolean" ? (on(key) ? "เปิด" : "ปิด") : text(key, "—"),
                    }))}
                />
            );
    }
    return (
        <AdminPreview
            caption={
                ["tax", "slip_verify", "game_topup"].includes(settingKey)
                    ? "ตัวอย่างค่าที่ระบบจะใช้หลังบันทึก"
                    : "ตัวอย่างอัปเดตตามค่าร่างในฟอร์ม"
            }
        >
            {body}
        </AdminPreview>
    );
}
