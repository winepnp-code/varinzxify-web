"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { RentalOverview, RentalPlan, RentalResponse } from "@api/modules/rental/rental.controller";
import { rentalAction } from "@/app/actions/rental";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/label";

const card = "space-y-4 rounded-2xl border bg-card p-5 shadow-sm";
const field = "mt-1 block h-11 w-full rounded-xl border bg-background px-3 text-base";
const title = "text-xl font-semibold";
const price = (n: number) => (n / 100).toLocaleString("th-TH", { style: "currency", currency: "THB" });
const date = (d: string) =>
    new Date(d).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });
const status: Record<string, string> = {
    active: "เปิดขาย",
    reserved: "จองชื่อแล้ว",
    provisioning: "กำลังเตรียมร้าน",
    grace: "ช่วงผ่อนผัน",
    suspended: "พักรับออเดอร์",
    failed: "เปิดร้านไม่สำเร็จ",
};
const labels: Record<string, string> = {
    games: "เติมเกม",
    mobile: "มือถือ",
    cards: "บัตร",
    shop: "สินค้า",
    fonts: "ฟอนต์",
    topup: "เติมเงิน",
    "line-stickers": "LINE",
    line: "LINE",
    ai: "AI",
    premium: "พรีเมียม",
    reseller: "ตัวแทน",
    reports: "รายงาน",
};
const amount = (f: FormData, key: string) => Math.round(Number(f.get(key)) * 100);
async function logo(file: FormDataEntryValue | null) {
    if (!(file instanceof File) || !file.size) return null;
    if (file.size > 128 * 1024 || !["image/webp", "image/png", "image/jpeg"].includes(file.type))
        throw new Error("กรุณาใช้ภาพ PNG, JPEG หรือ WebP ขนาดไม่เกิน 128 KB");
    return new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("อ่านรูปไม่สำเร็จ"));
        r.readAsDataURL(file);
    });
}

function PlanEditor({
    plan,
    save,
    busy,
}: {
    plan: RentalPlan;
    save: (action: string, input: unknown) => void;
    busy: boolean;
}) {
    return (
        <form
            className={card}
            onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                save("plan", {
                    code: plan.code,
                    enabled: f.has("enabled"),
                    monthly_satang: amount(f, "price"),
                    theme_satang: amount(f, "theme"),
                    storage_mb: Number(f.get("storage")),
                    staff_limit: Number(f.get("staff")),
                    ai_daily: Number(f.get("ai")),
                });
            }}
        >
            <h3 className="text-lg font-semibold capitalize">{plan.code}</h3>
            <p className="text-sm">{plan.features.map((k) => labels[k]).join(" · ") || "ร้านค้าพื้นฐาน"}</p>
            <label className="block">
                ค่าเช่าต่อเดือน (บาท)
                <input
                    className={field}
                    name="price"
                    type="number"
                    required
                    min={20}
                    max={100000}
                    step="0.01"
                    defaultValue={plan.monthly_satang === null ? "" : plan.monthly_satang / 100}
                />
            </label>
            <label className="block">
                เพิ่มธีม Studio ต่อเดือน (บาท)
                <input
                    className={field}
                    name="theme"
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    defaultValue={plan.theme_satang / 100}
                />
            </label>
            <label className="block">
                พื้นที่ (MB)
                <input name="storage" className={field} type="number" min={1} required defaultValue={plan.storage_mb} />
            </label>
            <div className="grid grid-cols-2 gap-2">
                <label>
                    พนักงาน
                    <input
                        className={field}
                        type="number"
                        name="staff"
                        required
                        min={0}
                        defaultValue={plan.staff_limit}
                    />
                </label>
                <label>
                    AI ต่อวัน
                    <input className={field} type="number" name="ai" required min={0} defaultValue={plan.ai_daily} />
                </label>
            </div>
            <label className="block">
                <input name="enabled" type="checkbox" defaultChecked={plan.enabled} /> เปิดขาย
            </label>
            <Button disabled={busy}>บันทึกแพ็กเกจ</Button>
        </form>
    );
}

export function RentalDashboard({ data, manage }: { data: RentalOverview; manage: boolean }) {
    const router = useRouter();
    const [busy, start] = useTransition();
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [response, setResponse] = useState<RentalResponse>({});
    const [selected, setSelected] = useState(data.plans[0]?.code);
    const [studio, setStudio] = useState(false);
    const plan = data.plans.find((p) => p.code === selected) ?? data.plans[0];
    const requests = useRef(new Map<string, string>());
    const notice = useRef<HTMLDivElement>(null);
    function save(action: string, input: unknown) {
        start(async () => {
            setError("");
            setMessage("");
            const result = await rentalAction(action, input);
            if (!result.ok) setError(result.message);
            else {
                if (result.data.id) requests.current.delete(action);
                if (action === "check" && !result.data.paid) setMessage("ยังไม่พบยอดชำระ กรุณาตรวจอีกครั้งก่อนชำระซ้ำ");
                else {
                    setResponse(result.data);
                    setMessage(
                        result.data.id
                            ? "ออกบิลแล้ว เลือกแสดง QR ที่รายการรอชำระ"
                            : result.data.paid
                              ? "ได้รับชำระเงินแล้ว"
                              : result.data.qr
                                ? "สแกนด้วยแอปธนาคาร"
                                : "บันทึกแล้ว",
                    );
                }
                router.refresh();
            }
            notice.current?.scrollIntoView({ block: "start" });
        });
    }
    function request(kind: string) {
        const id = requests.current.get(kind) ?? crypto.randomUUID();
        requests.current.set(kind, id);
        return id;
    }
    return (
        <div className="space-y-7">
            <div ref={notice} aria-live="polite" className="scroll-mt-6">
                <FieldError>{error}</FieldError>
                {message && <p className="font-medium text-primary">{message}</p>}
                {response.qr && response.expires && (
                    <div className={card}>
                        <Image src={response.qr} alt="QR ชำระค่าเช่า FeelFreePay" width={260} height={260} unoptimized />
                        <p>
                            ใช้ได้ถึง {date(response.expires)} น. · {response.reference}
                        </p>
                        <Button disabled={busy} onClick={() => save("check", response.reference)}>
                            ตรวจยอดชำระ
                        </Button>
                    </div>
                )}
                {response.support && (
                    <div className={card}>
                        <h3>ผลตรวจระบบร้าน</h3>
                        <pre className="whitespace-pre-wrap break-all">{JSON.stringify(response.support, null, 2)}</pre>
                    </div>
                )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-5">
                <div>
                    <p>{manage ? "ร้านทั้งหมด" : "เครดิตค่าเช่า"}</p>
                    <p className="text-3xl font-semibold">{manage ? data.stores.length : price(data.balance)}</p>
                </div>
                {manage && (
                    <div>
                        <p>รายได้ค่าเช่าเดือนนี้</p>
                        <p className="text-3xl font-semibold">{price(data.revenue)}</p>
                    </div>
                )}
                {!manage && (
                    <form
                        className="flex flex-wrap items-end gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            save("credit", {
                                request: request("credit"),
                                amount: amount(new FormData(e.currentTarget), "amount"),
                            });
                        }}
                    >
                        <label className="text-sm">
                            เติมเครดิตผ่าน FeelFreePay (บาท)
                            <input
                                className={field}
                                type="number"
                                name="amount"
                                min="20"
                                max="100000"
                                required
                                step=".01"
                            />
                        </label>
                        <Button disabled={busy}>สร้างบิลเติมเครดิต</Button>
                    </form>
                )}
                <Button variant="outline" disabled={busy} onClick={() => router.refresh()}>
                    อัปเดตสถานะ
                </Button>
            </div>
            {data.history.length > 0 && (
                <details className={card}>
                    <summary className="cursor-pointer font-medium">ประวัติชำระเงินล่าสุด</summary>
                    {data.history.map((b) => (
                        <p className="border-t pt-2 text-sm" key={b.id}>
                            {date(b.created_at)} ·{" "}
                            {b.kind === "credit" ? "เติมเครดิต" : data.stores.find((s) => s.id === b.store_id)?.slug} ·{" "}
                            {price(b.amount_satang)}
                        </p>
                    ))}
                </details>
            )}
            {data.bills.length > 0 && (
                <section className={card}>
                    <h2 className={title}>รายการรอชำระ</h2>
                    {data.bills.map((b) => (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3" key={b.id}>
                            <div>
                                <strong>
                                    {b.kind === "credit"
                                        ? "เติมเครดิต"
                                        : (b.kind === "renew" ? "ต่ออายุ " : "เปิดร้าน ") +
                                          data.stores.find((s) => s.id === b.store_id)?.slug}{" "}
                                    · {price(b.amount_satang)}
                                </strong>
                                <p className="text-sm">
                                    {b.kind === "start"
                                        ? "จองถึง " + date(new Date(Date.parse(b.created_at) + 1800000).toISOString())
                                        : b.kind === "renew"
                                          ? "ครบกำหนด " + date(b.due_at)
                                          : "ลงวันที่ " + date(b.created_at)}
                                </p>
                            </div>
                            {b.state === "review" ? (
                                <span>รอตรวจสอบการชำระ</span>
                            ) : (
                                <Button disabled={busy} onClick={() => save("qr", b.id)}>
                                    แสดง QR
                                </Button>
                            )}
                        </div>
                    ))}
                </section>
            )}
            {data.stores.length > 0 && (
                <section className="grid gap-4 md:grid-cols-2">
                    {data.stores.map((s) => (
                        <article key={s.id} className={card}>
                            <p className="text-sm font-medium text-primary">
                                {status[s.status]} · {s.plan}
                            </p>
                            <h2 className="break-all text-xl font-semibold">{s.slug}.vizmi.xyz</h2>
                            {s.paid_until && <p>ครบกำหนด {date(s.paid_until)} น.</p>}
                            {s.support_until && <p>อนุญาตดูผลตรวจระบบถึง {date(s.support_until)} น.</p>}
                            <div className="flex flex-wrap gap-2">
                                {s.paid_until && (
                                    <Button asChild variant="outline">
                                        <a href={"https://" + s.slug + ".vizmi.xyz"}>ดูร้าน</a>
                                    </Button>
                                )}
                                {manage ? (
                                    <>
                                        {s.support_until && (
                                            <Button disabled={busy} onClick={() => save("support.read", s.id)}>
                                                ดูผลตรวจระบบ
                                            </Button>
                                        )}
                                        {s.status === "failed" && (
                                            <Button disabled={busy} onClick={() => save("retry", s.id)}>
                                                ลองเปิดร้านอีกครั้ง
                                            </Button>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <Button
                                            disabled={busy}
                                            variant="soft"
                                            onClick={() => save(s.auto_renew ? "auto.off" : "auto.on", s.id)}
                                        >
                                            {s.auto_renew ? "หยุดหักเครดิต" : "หักเครดิตอัตโนมัติเมื่อครบกำหนด"}
                                        </Button>
                                        <Button
                                            disabled={busy}
                                            variant="outline"
                                            onClick={() => save("support.allow", s.id)}
                                        >
                                            ให้ทีมดูผลตรวจ 1 ชม.
                                        </Button>
                                        {s.support_until && (
                                            <Button
                                                disabled={busy}
                                                variant="ghost"
                                                onClick={() => save("support.stop", s.id)}
                                            >
                                                ยกเลิกสิทธิ์
                                            </Button>
                                        )}
                                    </>
                                )}
                            </div>
                        </article>
                    ))}
                </section>
            )}
            {manage ? (
                <>
                    <section className="grid gap-4 md:grid-cols-3">
                        {data.plans.map((p) => (
                            <PlanEditor plan={p} key={p.code} save={save} busy={busy} />
                        ))}
                    </section>
                    <section className={card}>
                        <h2 className={title}>ประวัติล่าสุด</h2>
                        {data.events.map((e) => (
                            <div className="break-all border-t pt-3 text-sm" key={e.id}>
                                {date(e.created_at)} · {data.stores.find((s) => s.id === e.store_id)?.slug} {e.action}{" "}
                                {typeof e.detail.amount_satang === "number" && price(e.detail.amount_satang)}{" "}
                                {e.action === "payment.review" && String(e.detail.reference)}
                            </div>
                        ))}
                    </section>
                </>
            ) : !plan ? (
                <p>ยังไม่มีแพ็กเกจที่เปิดรับสมัคร</p>
            ) : (
                <form
                    className={card}
                    onSubmit={async (e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        try {
                            save("order", {
                                plan: plan.code,
                                request: request("order"),
                                slug: f.get("slug"),
                                branding: {
                                    name: f.get("name"),
                                    theme: studio ? "studio" : "classic",
                                    color: f.get("color"),
                                    channels: f.getAll("channels"),
                                    logo: await logo(f.get("logo")),
                                },
                            });
                        } catch (err) {
                            setError((err as Error).message);
                            notice.current?.scrollIntoView();
                        }
                    }}
                >
                    <h2 className={title}>เปิดร้านใหม่</h2>
                    <div className="grid gap-3 md:grid-cols-3">
                        {data.plans.map((p) => (
                            <label
                                key={p.code}
                                className="cursor-pointer space-y-2 rounded-xl border p-4 has-checked:border-primary has-checked:bg-secondary"
                            >
                                <input
                                    type="radio"
                                    name="plan"
                                    checked={plan.code === p.code}
                                    onChange={() => setSelected(p.code)}
                                />{" "}
                                <strong className="capitalize">{p.code}</strong>
                                <p className="text-xl">{price(p.monthly_satang ?? 0)} / เดือน</p>
                                <p className="text-sm">
                                    {p.storage_mb} MB · พนักงาน {p.staff_limit} คน · AI {p.ai_daily} ครั้ง/วัน
                                </p>
                                <p className="text-sm">
                                    {p.features.map((k) => labels[k]).join(" · ") || "ร้านค้าพื้นฐาน"}
                                </p>
                            </label>
                        ))}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label>
                            ชื่อร้าน
                            <input name="name" required maxLength={60} className={field} />
                        </label>
                        <label>
                            ชื่อเว็บ .vizmi.xyz
                            <input
                                className={field}
                                name="slug"
                                required
                                pattern="[a-z][a-z0-9\-]{1,38}[a-z0-9]"
                                placeholder="my-shop"
                                title="ภาษาอังกฤษตัวเล็ก 3 ถึง 40 ตัว คั่นด้วยขีดกลางได้"
                            />
                        </label>
                        <label>
                            โลโก้ สูงสุด 128 KB
                            <input type="file" name="logo" accept="image/jpeg,image/png,image/webp" className={field} />
                        </label>
                        <label>
                            สีหลัก
                            <input type="color" name="color" defaultValue="#bb3976" className={field} />
                        </label>
                    </div>
                    <label className="block">
                        <input type="checkbox" checked={studio} onChange={(e) => setStudio(e.target.checked)} /> ใช้ธีม
                        Studio แบบเข้ม เพิ่ม {price(plan.theme_satang)} ต่อเดือน
                    </label>
                    <fieldset key={plan.code} className="flex flex-wrap gap-4">
                        <legend className="mb-2">ช่องทางขาย</legend>
                        {[
                            "shop",
                            "fonts",
                            "topup",
                            ...(plan.features.includes("games") ? ["games", "mobile", "cards"] : []),
                            ...(plan.features.includes("line") ? ["line-stickers"] : []),
                        ].map((c) => (
                            <label key={c}>
                                <input type="checkbox" name="channels" value={c} defaultChecked={c === "shop"} />{" "}
                                {labels[c]}
                            </label>
                        ))}
                    </fieldset>
                    <p className="text-sm">เริ่มนับเดือนแรกเมื่อร้านพร้อม หลังครบกำหนด 3 วันจะพักรับคำสั่งซื้อใหม่ ประวัติเดิมยังดูได้</p>
                    <Button loading={busy}>
                        จองและออกบิล {price((plan.monthly_satang ?? 0) + (studio ? plan.theme_satang : 0))}
                    </Button>
                </form>
            )}
        </div>
    );
}
