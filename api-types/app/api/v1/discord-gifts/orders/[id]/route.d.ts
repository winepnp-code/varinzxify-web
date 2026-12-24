export declare const dynamic = "force-dynamic";
export declare const maxDuration = 60;
/** หน้าสถานะของลูกค้า · ยังไม่จบ = ถามผลจากผู้ให้บริการเบื้องหลัง (คิวกันถามถี่เองทุก 20 วินาที) */
export declare function GET(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}): Promise<Response>;
