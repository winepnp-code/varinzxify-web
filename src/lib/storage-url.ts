import { publicEnv } from "@/lib/env";

/** URL สาธารณะของรูปใน bucket product-images (สินค้า โลโก้ แบนเนอร์) */
export const publicImageUrl = (path: string | null | undefined) =>
    path ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}` : null;
