import { toggleProduct } from "@/app/actions/admin";
import { StatusToggle } from "@/components/features/admin/status-toggle";
import {
    AdminHeader,
    DataTable,
    flat,
    NewButton,
    Pager,
    SearchBar,
    Select,
    type SP,
    StatusBadge,
} from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "สินค้า" };
const STATUS = [
    { value: "active", label: "เปิดขาย" },
    { value: "draft", label: "ซ่อน (ฉบับร่าง)" },
    { value: "out_of_stock", label: "สินค้าหมด" },
    { value: "archived", label: "เก็บถาวร" },
];

type Row = {
    id: string;
    name: string;
    slug: string;
    status: string;
    is_featured: boolean;
    sold_count: number;
    rating_avg: number | null;
    category: { name: string } | null;
    variants: { id: string }[];
};

export default async function AdminProducts({ searchParams }: { searchParams: SP }) {
    await requireStaff("products.manage");
    const sp = flat(await searchParams);
    const { items, meta } = await adminApi.products(sp);
    return (
        <>
            <AdminHeader
                title="สินค้าและแพ็กเกจ"
                subtitle="กดสวิตช์เพื่อเปิดขายหรือซ่อนสินค้าได้ทันที · ราคา แพ็กเกจ รูป แก้ในหน้าสินค้า · ฟอนต์จัดการแยกที่เมนู «ร้านฟอนต์ · ใบอนุญาต → ฟอนต์ทั้งหมด»"
                actions={<NewButton href="/admin/products/new" label="เพิ่มสินค้า" />}
            />
            <SearchBar q={sp.q} placeholder="ชื่อสินค้าหรือ slug">
                <Select name="status" label="สถานะ" value={sp.status} options={STATUS} />
            </SearchBar>
            <DataTable<Row>
                rows={items as unknown as Row[]}
                rowHref={(r) => `/admin/products/${r.id}`}
                columns={[
                    { label: "สินค้า", cell: (r) => r.name },
                    { label: "หมวด", cell: (r) => r.category?.name ?? "—" },
                    { label: "แพ็กเกจ", cell: (r) => r.variants.length },
                    { label: "ขายแล้ว", cell: (r) => r.sold_count.toLocaleString("th-TH") },
                    { label: "คะแนน", cell: (r) => r.rating_avg?.toFixed(1) ?? "—" },
                    {
                        label: "การขาย",
                        cell: (r) =>
                            r.status === "archived" ? (
                                <StatusBadge value={r.status} label="เก็บถาวร" />
                            ) : (
                                <span className="flex flex-col items-start gap-1">
                                    <StatusToggle
                                        checked={r.status === "active" || r.status === "out_of_stock"}
                                        onToggle={toggleProduct.bind(null, r.id)}
                                    />
                                    {r.status === "out_of_stock" && <StatusBadge value={r.status} label="สินค้าหมด" />}
                                </span>
                            ),
                    },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
