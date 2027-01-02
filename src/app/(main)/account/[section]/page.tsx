import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ACCOUNT_SECTIONS } from "@/components/features/account/account-sections";
import MarkReadButton from "@/components/features/account/mark-read";
import MfaSettings from "@/components/features/account/mfa-settings";
import { MyProducts } from "@/components/features/account/my-products";
import { OrderList } from "@/components/features/account/order-list";
import { ProfileHistoryList } from "@/components/features/account/profile-history";
import { ReceiptList } from "@/components/features/account/receipt-list";
import { AccountDeleteForm } from "@/components/features/account/account-delete";
import { EmailChangeForm, PasswordChangeForm } from "@/components/features/account/security-forms";
import { Pager } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { OrderGroupTabs } from "@/components/ui/order-group-tabs";
import { EmptyState } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { paysWholesale } from "@/lib/validators/access";
import { demoMode, getSettings } from "@/lib/data";
import { hiddenAccountSections } from "@/lib/features";
import { customerOrderTabs, pickOrderTab } from "@/lib/order-groups";
import { formatTHB } from "@/lib/validators/money";

type Params = Promise<{ section: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { section } = await params;
    const s = ACCOUNT_SECTIONS.find((x) => x.slug === section);
    return { title: s?.label ?? "บัญชีของฉัน", robots: { index: false } };
}

const fmtDate = (d: string) => new Date(d).toLocaleDateString("th-TH", { dateStyle: "medium" });

export default async function AccountSectionPage({
    params,
    searchParams,
}: {
    params: Params;
    searchParams: Promise<{ mfa?: string; tab?: string; page?: string }>;
}) {
    const { section } = await params;
    const meta = ACCOUNT_SECTIONS.find((s) => s.slug === section);
    if (!meta || !section) notFound();
    // ตรวจผู้ใช้ไปพร้อมกับโหลดข้อมูลของหัวข้อ · load() รอผลตรวจก่อนคืนข้อมูลเสมอ
    const gate = (async () => {
        const actor = await requireActor(`/account/${section}`);
        if (hiddenAccountSections((await getSettings()).features, actor).includes(section)) notFound();
        if (section === "settings" && actor.ownerInvitePending && (await searchParams).mfa === "required") {
            redirect("/auth/owner-setup");
        }
        return actor;
    })();
    gate.catch(() => undefined);
    async function load<T>(data: Promise<T>): Promise<T> {
        data.catch(() => undefined);
        await gate;
        return data;
    }
    const title = <h1 className="mb-6 text-3xl">{meta.label}</h1>;
    if (demoMode) await gate;
    if (demoMode)
        return (
            <>
                {title}
                <EmptyState title="โหมดตัวอย่าง" hint="ตั้งค่า Supabase เพื่อดูข้อมูลจริง" />
            </>
        );

    switch (section) {
        case "receipts": {
            const receipts = await load(accountApi.receipts());
            return (
                <>
                    {title}
                    <p className="mb-4 text-sm text-muted-foreground">
                        ออกให้ทุกครั้งที่ชำระเงิน (คำสั่งซื้อที่จ่ายด้วยยอดเงินในกระเป๋า ดูใบเสร็จของรายการเติมเงิน)
                        {paysWholesale(await gate) && (
                            <>
                                {" · "}
                                <Link href="/account/tax-invoices" className="text-primary hover:underline">
                                    ขอใบกำกับภาษี
                                </Link>
                            </>
                        )}
                    </p>
                    <ReceiptList items={receipts} />
                </>
            );
        }
        case "orders": {
            // แท็บหมวด (ทั้งหมด / แอปพรีเมียม / สติกเกอร์ LINE / ...) ← lib/order-groups.ts
            const sp = await searchParams;
            const tabs = customerOrderTabs(await getSettings());
            const tab = pickOrderTab(tabs, sp.tab);
            const { items, meta: paging } = await load(accountApi.orders({
                pageSize: 20,
                page: Math.max(1, Math.floor(Number(sp.page) || 1)),
                ...(tab.key ? { kind: tab.key } : {}),
            }));
            return (
                <>
                    {title}
                    <OrderGroupTabs
                        tabs={tabs}
                        active={tab.key}
                        href={(t) => `/account/orders${t ? `?tab=${t}` : ""}`}
                        className="mb-4"
                    />
                    <OrderList
                        orders={items}
                        empty={tab.key ? "ยังไม่มีคำสั่งซื้อในหมวดนี้" : undefined}
                        shop={tab.shop}
                    />
                    <Pager meta={paging} params={{ tab: tab.key }} />
                </>
            );
        }
        case "payments": {
            const { items } = await load(accountApi.orders({ pageSize: 30 }));
            const payments = items.flatMap((o) =>
                o.payments.map((p) => ({ ...p, order_no: o.order_no, amount: o.amount_satang })),
            );
            if (!payments.length)
                return (
                    <>
                        {title}
                        <EmptyState />
                    </>
                );
            return (
                <>
                    {title}
                    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                        {payments.map((p) => (
                            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                                <span>
                                    {p.order_no}
                                    <span className="block text-xs text-muted-foreground">{p.method}</span>
                                </span>
                                <Badge
                                    tone={
                                        p.status === "successful"
                                            ? "mint"
                                            : p.status === "pending"
                                              ? "peach"
                                              : "neutral"
                                    }
                                >
                                    {p.status}
                                </Badge>
                                <b>{formatTHB(p.amount)}</b>
                            </li>
                        ))}
                    </ul>
                </>
            );
        }
        case "packages": {
            // สินค้าของฉัน: สินค้าที่ซื้อ (การ์ดรับสินค้า) + แพ็กเกจที่ใช้งานอยู่ (ต่ออายุได้)
            const [subs, { items: orders }] = await load(Promise.all([
                accountApi.subscriptions(),
                accountApi.orders({ pageSize: 20 }),
            ]));
            const bought = orders.filter((o) => o.paid_at);
            if (!subs.length && !bought.length)
                return (
                    <>
                        {title}
                        <EmptyState title="ยังไม่มีสินค้า" action={{ href: "/products", label: "เลือกซื้อสินค้า" }} />
                    </>
                );
            return (
                <>
                    {title}
                    {bought.length > 0 && (
                        <section className="flex flex-col gap-3">
                            <h2 className="text-lg">สินค้าที่ซื้อ</h2>
                            <MyProducts orders={bought} />
                        </section>
                    )}
                    {subs.length > 0 && <h2 className="text-lg">แพ็กเกจที่ใช้งานอยู่</h2>}
                    <ul className="grid gap-3 sm:grid-cols-2">
                        {subs.map((s) => {
                            const days = Math.ceil((new Date(s.expires_at).getTime() - Date.now()) / 86_400_000);
                            return (
                                <li
                                    key={s.id}
                                    className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5"
                                >
                                    <p className="font-medium">{s.variant.product.name}</p>
                                    <p className="text-sm text-muted-foreground">{s.variant.name}</p>
                                    <p className="text-sm">
                                        หมดอายุ {fmtDate(s.expires_at)}{" "}
                                        {days > 0 ? (
                                            <Badge tone={days <= 3 ? "peach" : "mint"}>อีก {days} วัน</Badge>
                                        ) : (
                                            <Badge tone="neutral">หมดอายุแล้ว</Badge>
                                        )}
                                    </p>
                                    {/* ดูข้อมูลการใช้งาน/คัดลอก → หน้าออเดอร์ (premium-delivery.tsx) */}
                                    {s.item?.order_id && (
                                        <Link
                                            href={`/account/orders/${s.item.order_id}`}
                                            className="text-sm text-primary hover:underline"
                                        >
                                            ดูข้อมูลการใช้งาน
                                        </Link>
                                    )}
                                    {s.variant.renewable && (
                                        <Link
                                            href={`/products/${s.variant.product.slug}?renew=${s.order_item_id}`}
                                            className={buttonVariants({ size: "sm", variant: "soft" })}
                                        >
                                            ต่ออายุ
                                        </Link>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </>
            );
        }
        case "favorites": {
            const favs = (await load(accountApi.favorites())).flatMap((f) => (f.product ? [{ product: f.product }] : []));
            if (!favs.length)
                return (
                    <>
                        {title}
                        <EmptyState title="ยังไม่มีรายการโปรด" />
                    </>
                );
            return (
                <>
                    {title}
                    <ul className="flex flex-col gap-2">
                        {favs.map((f) => (
                            <li key={f.product.slug}>
                                <Link className="text-primary hover:underline" href={`/products/${f.product.slug}`}>
                                    {f.product.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </>
            );
        }
        case "coupons": {
            const coupons = (await load(accountApi.coupons())) as {
                id: string;
                code: string;
                description: string | null;
                used: boolean;
                expires_at: string | null;
            }[];
            if (!coupons.length)
                return (
                    <>
                        {title}
                        <EmptyState title="ยังไม่มีคูปอง" />
                    </>
                );
            return (
                <>
                    {title}
                    <ul className="grid gap-3 sm:grid-cols-2">
                        {coupons.map((c) => (
                            <li
                                key={c.id}
                                className="flex flex-col gap-1 rounded-xl border border-dashed border-primary/40 bg-pastel-pink/40 p-5"
                            >
                                <code className="font-display text-lg">{c.code}</code>
                                {c.description && <p className="text-sm text-muted-foreground">{c.description}</p>}
                                <p className="text-xs text-muted-foreground">
                                    {c.used
                                        ? "ใช้แล้ว"
                                        : c.expires_at
                                          ? `ใช้ได้ถึง ${fmtDate(c.expires_at)}`
                                          : "ไม่มีวันหมดอายุ"}
                                </p>
                            </li>
                        ))}
                    </ul>
                </>
            );
        }
        case "wallet": {
            const w = await load(accountApi.wallet());
            const REASON: Record<string, string> = {
                topup: "เติมเงิน",
                purchase: "ซื้อสินค้า",
                refund: "คืนเครดิต",
                adjust: "ร้านปรับยอด",
            };
            const TOPUP: Record<string, string> = { pending: "รอตรวจ", approved: "สำเร็จ", rejected: "ไม่ผ่าน" };
            return (
                <>
                    {title}
                    <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/70 p-6 text-primary-foreground shadow-lg">
                        <p className="text-sm opacity-90">ยอดเงินคงเหลือ</p>
                        <p className="mt-1 text-4xl font-semibold tabular-nums">{formatTHB(w.balance_satang)}</p>
                        <p className="mt-2 text-xs opacity-80">ใช้ชำระค่าสินค้าได้ทันทีที่หน้าชำระเงิน</p>
                        <Link
                            href="/account/wallet/topup"
                            className={buttonVariants({ variant: "soft", className: "mt-4" })}
                        >
                            เติมเงินเข้ากระเป๋า
                        </Link>
                    </div>
                    <div className="grid gap-6">
                        <section className="flex flex-col gap-4">
                            {(w.topups.length > 0 || w.gateway_topups.length > 0) && (
                                <div className="rounded-2xl border border-border bg-card p-5">
                                    <h2 className="mb-3 text-lg">รายการเติมเงินล่าสุด</h2>
                                    <ul className="divide-y divide-border text-sm">
                                        {[...w.topups, ...w.gateway_topups].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((t) => (
                                            <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                                                <span>
                                                    {formatTHB(t.amount_satang)} · {({ bank: "โอนธนาคาร", gift: "อั่งเปา", promptpay: "PromptPay QR", truemoney: "TrueMoney Wallet" })[t.method]}
                                                    <span className="block text-xs text-muted-foreground">
                                                        {fmtDate(t.created_at)}
                                                        {"note" in t && t.note ? ` · ${t.note}` : ""}
                                                    </span>
                                                    <span className="block text-xs text-muted-foreground">
                                                        ค่าธรรมเนียม {formatTHB(t.fee_satang)} · เครดิตสุทธิ {formatTHB(t.amount_satang - t.fee_satang)}
                                                    </span>
                                                    {"review_reason" in t && t.review_reason && <span className="block text-xs text-muted-foreground">{t.review_reason}</span>}
                                                    {"reference_no" in t && t.reference_no && <Link href={`/account/wallet/topup?charge=${t.id}`} className="block break-all text-xs text-primary hover:underline">ดูรายการ {t.reference_no}</Link>}
                                                </span>
                                                <Badge
                                                    tone={
                                                        t.status === "approved"
                                                            ? "mint"
                                                            : t.status === "pending"
                                                              ? "peach"
                                                              : "neutral"
                                                    }
                                                >
                                                    {TOPUP[t.status] ?? (t.status === "expired" ? "หมดอายุ" : t.status === "reconcile" ? "รอตรวจยอด" : t.status)}
                                                </Badge>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            <div className="rounded-2xl border border-border bg-card p-5">
                                <h2 className="mb-3 text-lg">ประวัติการใช้เงิน</h2>
                                {w.transactions.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">ยังไม่มีรายการ</p>
                                ) : (
                                    <ul className="divide-y divide-border text-sm">
                                        {w.transactions.map((t) => (
                                            <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                                                <span>
                                                    {REASON[t.reason] ?? t.reason}
                                                    <span className="block text-xs text-muted-foreground">
                                                        {fmtDate(t.created_at)}
                                                        {t.note ? ` · ${t.note}` : ""}
                                                    </span>
                                                </span>
                                                <span
                                                    className={
                                                        t.delta_satang > 0
                                                            ? "font-medium text-success tabular-nums"
                                                            : "font-medium text-destructive tabular-nums"
                                                    }
                                                >
                                                    {/* formatTHB รับเฉพาะยอดไม่ติดลบ รายการหักเงินจึงใส่เครื่องหมายเอง */}
                                                    {t.delta_satang > 0 ? "+" : "-"}
                                                    {formatTHB(Math.abs(t.delta_satang))}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </section>
                    </div>
                </>
            );
        }
        case "stars": {
            const card = await load(accountApi.starCard());
            return (
                <>
                    {title}
                    <p className="mb-4">
                        มีดาว <b className="text-primary">{card.stars}</b> ดวง
                    </p>
                    <Link href="/rewards" className={buttonVariants({ variant: "soft" })}>
                        ดูบัตรสะสมดาวและประวัติ
                    </Link>
                </>
            );
        }
        case "redemptions": {
            const rows = (await load(accountApi.redemptions())) as unknown as {
                id: string;
                stars_spent: number;
                status: string;
                created_at: string;
                reward: { name: string };
            }[];
            if (!rows.length)
                return (
                    <>
                        {title}
                        <EmptyState
                            title="ยังไม่เคยแลกรางวัล"
                            action={{ href: "/rewards/redeem", label: "แลกของรางวัล" }}
                        />
                    </>
                );
            return (
                <>
                    {title}
                    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                        {rows.map((r) => (
                            <li key={r.id} className="flex justify-between gap-3 p-4 text-sm">
                                <span>
                                    {r.reward.name}
                                    <span className="block text-xs text-muted-foreground">{fmtDate(r.created_at)}</span>
                                </span>
                                <span>
                                    -{r.stars_spent} ดาว · {r.status}
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            );
        }
        case "reviews": {
            const rows = await load(accountApi.reviews());
            if (!rows.length)
                return (
                    <>
                        {title}
                        <EmptyState title="ยังไม่มีรีวิว" hint="รีวิวได้จากหน้ารายละเอียดคำสั่งซื้อที่ส่งมอบแล้ว" />
                    </>
                );
            return (
                <>
                    {title}
                    <ul className="flex flex-col gap-3">
                        {rows.map((r) => (
                            <li key={r.id} className="rounded-xl border border-border bg-card p-4 text-sm">
                                <p className="font-medium">
                                    {r.product?.name ?? "-"} · {r.rating}/5
                                </p>
                                {r.body && <p className="text-muted-foreground">{r.body}</p>}
                                <Badge tone={r.status === "published" ? "mint" : "peach"} className="mt-2">
                                    {r.status === "published"
                                        ? "เผยแพร่แล้ว"
                                        : r.status === "pending"
                                          ? "รอตรวจสอบ"
                                          : "ไม่ผ่าน"}
                                </Badge>
                            </li>
                        ))}
                    </ul>
                </>
            );
        }
        case "claims": {
            const tickets = (await load(accountApi.tickets())) as {
                id: string;
                ticket_no: string;
                subject: string;
                status: string;
                created_at: string;
                claim: { status: string }[] | null;
            }[];
            return (
                <>
                    {title}
                    <Link href="/support#support-form" className={buttonVariants({ className: "mb-4" })}>
                        แจ้งเรื่องใหม่
                    </Link>
                    {tickets.length ? (
                        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                            {tickets.map((t) => (
                                <li key={t.id} className="flex flex-wrap justify-between gap-3 p-4 text-sm">
                                    <span>
                                        {t.ticket_no} · {t.subject}
                                        <span className="block text-xs text-muted-foreground">
                                            {fmtDate(t.created_at)}
                                        </span>
                                    </span>
                                    <Badge tone="lavender">{t.claim?.[0]?.status ?? t.status}</Badge>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState title="ยังไม่มีรายการแจ้งเคลม" />
                    )}
                </>
            );
        }
        case "notifications": {
            const rows = await load(accountApi.notifications());
            return (
                <>
                    {title}
                    {rows.some((n) => !n.read_at) && <MarkReadButton />}
                    {rows.length ? (
                        <ul className="mt-4 flex flex-col gap-2">
                            {rows.map((n) => (
                                <li
                                    key={n.id}
                                    className={
                                        n.read_at
                                            ? "rounded-xl border border-border bg-card p-4"
                                            : "rounded-xl border border-primary/30 bg-pastel-pink/40 p-4"
                                    }
                                >
                                    <p className="font-medium">
                                        {n.link ? (
                                            <Link href={n.link} className="hover:underline">
                                                {n.title}
                                            </Link>
                                        ) : (
                                            n.title
                                        )}
                                    </p>
                                    {n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
                                    <p className="text-xs text-muted-foreground">
                                        {new Date(n.created_at).toLocaleString("th-TH")}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState title="ไม่มีการแจ้งเตือน" />
                    )}
                </>
            );
        }
        case "settings": {
            // ความปลอดภัย: รหัสผ่าน / อีเมล / 2FA / ประวัติการแก้ไขบัญชี (API /me/profile, /me/profile/history)
            const [me, history] = await load(Promise.all([accountApi.profile(), accountApi.profileHistory()]));
            return (
                <>
                    {title}
                    {(await searchParams).mfa === "required" && (
                        <p role="alert" className="mb-4 rounded-xl bg-pastel-peach p-4 text-sm">
                            บัญชี super admin ต้องเปิดและยืนยันการยืนยันตัวตนสองขั้นตอน (2FA) ก่อนเข้าหลังบ้าน — ตั้งค่าด้านล่าง
                            แล้วออกจากระบบและเข้าสู่ระบบใหม่
                        </p>
                    )}
                    <div className="flex flex-col gap-5">
                        <PasswordChangeForm hasPassword={me.has_password} />
                        <EmailChangeForm current={me.email} />
                        {/* 2FA ใช้เฉพาะ super admin · สมาชิกอื่นเห็นเฉพาะตอนเคยเปิดไว้ (ให้กดปิดได้) */}
                        <MfaSettings allowEnroll={(await gate).roles.includes("super_admin")} />
                        <section
                            aria-labelledby="history-title"
                            className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
                        >
                            <h2 id="history-title" className="text-lg">
                                ประวัติการเปลี่ยนแปลงบัญชี
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                20 รายการล่าสุด — ถ้าเห็นรายการที่ไม่ได้ทำเอง ให้เปลี่ยนรหัสผ่านและติดต่อร้านทันที
                            </p>
                            <ProfileHistoryList items={history} />
                        </section>
                        <AccountDeleteForm hasPassword={me.has_password} />
                    </div>
                </>
            );
        }
        default:
            notFound();
    }
}
