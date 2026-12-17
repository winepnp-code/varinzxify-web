import Link from "next/link";
import { CategoryIcon } from "@/components/ui/icon";
import { publicImageUrl } from "@/lib/storage-url";

const tones = ["bg-pastel-pink","bg-pastel-lavender","bg-pastel-mint","bg-pastel-peach","bg-pastel-sky"];

// รูปอยู่ทางขวา ไล่สีใต้ข้อความเพื่อให้อ่านได้แม้ภาพมีรายละเอียดมาก
export function CategoryCard({category:c,index}:{category:{slug:string;name:string;icon?:string|null;image_path?:string|null;product_count:number};index:number}){
    const src=publicImageUrl(c.image_path);
    return <Link href={`/products?category=${c.slug}`}
        className={`group relative isolate flex h-full min-h-32 flex-col justify-end overflow-hidden rounded-2xl p-4 transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring sm:min-h-40 sm:p-5 ${tones[index%tones.length]}`}>
        {src ? <>
            {/* eslint-disable-next-line @next/next/no-img-element -- รูปจากคลังย่อแล้ว */}
            <img src={src} alt="" width={800} height={450} loading="lazy" className="absolute inset-0 -z-20 size-full object-cover object-right transition-transform group-hover:scale-105"/>
            <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-tr from-card via-card/80 to-transparent"/>
        </> : <span aria-hidden="true" className="absolute -right-3 -bottom-3 -z-10 rotate-[-10deg] text-primary opacity-[.17] transition-transform group-hover:rotate-0">
            <CategoryIcon name={c.icon ?? null} className="size-24 sm:size-32"/>
        </span>}
        <span className="max-w-[92%] font-display text-base leading-snug font-semibold wrap-anywhere sm:text-xl">{c.name}</span>
        <span className="mt-1 text-xs text-muted-foreground sm:text-sm">{c.product_count.toLocaleString("th-TH")} สินค้า</span>
    </Link>;
}
