"use server";
import { revalidatePath } from "next/cache";
import { rentalApi } from "@/lib/api/endpoints";
import { run } from "./result";

export async function rentalAction(action: string, input: unknown) {
    return run(async () => {
        const portal = process.env.RENTAL_PORTAL;
        if (portal !== "rent" && portal !== "manage") throw new Error("portal disabled");
        const result = await rentalApi.submit(action, input);
        revalidatePath("/" + portal);
        return result;
    });
}
