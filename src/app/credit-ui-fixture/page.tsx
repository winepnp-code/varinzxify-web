import { notFound } from "next/navigation";
import CreditTopup from "@/components/features/account/credit-topup";

export default function Fixture() {
    if (process.env.NODE_ENV !== "development") notFound();
    return <main className="container-page max-w-3xl py-8"><CreditTopup
        basePath="/topup" enabled={{ bank: true, promptpay: true, gift: true }} balance={24000}
        rules={{ min_satang: 2000, max_satang: 10000000, presets: [5000,10000,20000,50000], bank_fee_bps: 0, qr_fee_bps: 0, gift_fee_bps: 290, qr_provider: "omise", receiver_name: "Test", scan_qr_minutes: 5 }}
        accounts={[{ bank: "kbank", account_name: "Fixture Company", account_no: "1234567890", enabled: true, note: "" }]}
    /></main>;
}
