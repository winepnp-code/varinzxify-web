import Link from "next/link";
import { requireActor } from "@/lib/auth";
import { rentalApi } from "@/lib/api/endpoints";
import { run } from "@/app/actions/result";
import { RentalDashboard } from "./dashboard";

export async function RentalPage({ manage }: { manage: boolean }) {
    const actor = await requireActor(manage ? "/manage" : "/rent");
    const result = await run(() => rentalApi.overview(manage));
    return (
        <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-9">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="font-medium text-primary">VIZMI / {manage ? "MANAGE" : "RENT"}</p>
                    <h1 className="text-3xl font-semibold">{manage ? "จัดการแพลตฟอร์ม" : "ร้านของฉัน"}</h1>
                </div>
                <Link href="/account/settings" className="break-all text-sm underline">
                    {actor.email} · ตั้งค่าบัญชี
                </Link>
            </header>
            {result.ok ? (
                <RentalDashboard data={result.data} manage={manage} />
            ) : (
                <section className="space-y-4 rounded-2xl border bg-card p-6">
                    <p>{result.message}</p>
                    <Link className="text-primary underline" href="/account/settings">
                        {manage ? "ยืนยัน 2FA ด้วยบัญชีเจ้าของแพลตฟอร์ม" : "ตรวจสอบบัญชีและยืนยันอีเมล"}
                    </Link>
                </section>
            )}
        </main>
    );
}
