import { notFound } from "next/navigation";
import { RentalPage } from "@/components/rental/page";

export default async function Page() {
    if (process.env.RENTAL_PORTAL !== "rent") notFound();
    return <RentalPage manage={false} />;
}
