import { type Actor } from '../../common/guards/actor.guard';
/**
 * งานหลังบ้านเฉพาะทาง (นอกเหนือ CRUD ทั่วไป) — ทุกฟังก์ชันตรวจสิทธิ์ก่อน
 */
export declare const opsService: {
    /**
     * รายการสินค้าหลังบ้าน (ไม่รวมฟอนต์ ซึ่งจัดการที่ /admin/fonts
     *   และแถวที่ระบบสร้างให้ออเดอร์สติกเกอร์ LINE / Discord ← categories/internal-categories.ts)
     *   group=app   → หน้า /admin/products/apps  (แอปพรีเมียม = products.kind 'app')
     *   group=wepay → หน้า /admin/products/wepay (มีตัวเลือกที่ผูกรหัส wepay.*) กรองย่อยด้วย kind
     *   ไม่ใส่ group → หน้า /admin/products (ทั้งหมด)
     * ตัวกรองอื่น: status · category (id หมวด) · stock=in|out · q
     */
    productsList(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: {
            id: string;
            slug: string;
            name: string;
            kind: string;
            status: string;
            is_featured: boolean;
            sold_count: number;
            rating_avg: number | null;
            updated_at: string;
            category: {
                name: string;
            } | null;
            image_path: string | null;
            variants: {
                id: string;
                code: string;
                name: string;
                sale_price_satang: number;
                active: boolean;
                sort: number;
                delivery_mode: string;
                form_template_id: string | null;
                available: number | null;
            }[];
            in_stock: boolean;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    productDetail(actor: Actor | null, id: string): Promise<Record<string, unknown> & {
        variants: (Record<string, unknown> & {
            id: string;
            sort: number;
        })[];
        images: {
            id: string;
            storage_path: string;
            alt: string | null;
            sort: number;
        }[];
    } & {
        variants: Record<string, unknown>[];
    }>;
    productImageUpload(actor: Actor | null, productId: string, contentType: string): Promise<{
        path: string;
        token: string;
    }>;
    productImageAttach(actor: Actor | null, productId: string, path: string, alt?: string): Promise<void>;
    productImageRemove(actor: Actor | null, imageId: string): Promise<void>;
    /** เปิดขาย / ซ่อนสินค้า (ซ่อน = draft: ลูกค้าไม่เห็นและสั่งซื้อไม่ได้) */
    setProductStatus(actor: Actor | null, id: string, status: unknown): Promise<{
        id: string;
        status: string;
    }>;
    /** เปิดขาย / ซ่อนแพ็กเกจเดียว */
    setVariantActive(actor: Actor | null, id: string, active: unknown): Promise<{
        id: string;
        active: boolean;
    }>;
    /** URL อัปโหลดไฟล์เพลงของร้าน (bucket store-music สาธารณะ ≤ 10 MB) → หน้าเว็บ admin/music-songs.tsx */
    songUpload(actor: Actor | null, contentType: string): Promise<{
        path: string;
        token: string;
    }>;
    /** URL อัปโหลดรูปโลโก้/favicon/แบนเนอร์/ป๊อปอัป (ฝั่งเว็บย่อเป็น WebP ก่อนอัปโหลด) */
    assetUpload(actor: Actor | null, kind: unknown, contentType: string): Promise<{
        path: string;
        token: string;
    }>;
    inventoryOverview(actor: Actor | null): Promise<{
        variant_id: string;
        product_name: string;
        variant_name: string;
        delivery_mode: string;
        available: number | null;
        reserved: number;
        delivered: number;
        low_stock_threshold: number;
        active: boolean;
        delivery_template: {
            fields: {
                key: string;
                label: string;
                required: boolean;
            }[];
            text: string;
        } | null;
    }[]>;
    setStockCounter(actor: Actor | null, variantId: string, value: number | null): Promise<void>;
    voidAvailableStock(actor: Actor | null, variantId: string, count: number): Promise<{
        voided: number;
    }>;
    orderDetail(actor: Actor | null, id: string): Promise<{
        items: {
            game_delivery: unknown;
        }[];
    }>;
    cancelOrder(actor: Actor | null, id: string): Promise<void>;
    /** ออเดอร์ที่จ่ายแล้วแต่ร้านไม่พร้อมส่ง: คืนเครดิตเข้ากระเป๋า (DB cancel_paid_order กันคืนซ้ำ) + แจ้งในเว็บและอีเมล */
    cancelPaidOrder(actor: Actor | null, id: string, input: unknown): Promise<{
        refunded_satang: number;
    }>;
    resendReceipt(actor: Actor | null, id: string): Promise<void>;
    exportOrders(actor: Actor | null, params: Record<string, unknown>): Promise<string>;
    slipQueue(actor: Actor | null, status?: 'pending' | 'approved' | 'rejected'): Promise<{
        id: string;
        status: string;
        storage_path: string;
        declared_amount_satang: number;
        verified_amount_satang: number | null;
        auto_verified: boolean;
        review_reason: string | null;
        verify_provider: string | null;
        created_at: string;
        payment: {
            id: string;
            amount_satang: number;
            order: {
                id: string;
                order_no: string;
                email: string;
                status: string;
            };
        };
    }[]>;
    customerDetail(actor: Actor | null, id: string): Promise<{
        profile: Record<string, unknown>;
        spent: {
            total: number;
            count: number;
        };
        orders: {
            id: string;
            order_no: string;
            status: string;
            amount_satang: number;
            created_at: string;
        }[];
        roles: string[];
        membership: {
            expires_at: string | null;
            plan: {
                name: string;
            };
        } | null;
        coupons: {
            id: string;
            discount_satang: number;
            used_at: string;
            coupon: {
                code: string;
            } | null;
        }[] | null;
    }>;
    adjustStars(actor: Actor | null, userId: string, delta: number, note: string): Promise<void>;
    reviewsQueue: (actor: Actor | null, status?: string) => Promise<{
        body: any;
        created_at: any;
        customer: {
            customer_code: any;
        }[];
        id: any;
        images: {
            storage_path: any;
        }[];
        pinned: any;
        product: {
            name: any;
        }[];
        rating: any;
        replied_at: any;
        reply: any;
        status: any;
    }[]>;
    ticketsList: (actor: Actor | null, params: Record<string, unknown>) => Promise<{
        items: {
            claim: {
                id: any;
                status: any;
            }[];
            created_at: any;
            email: any;
            id: any;
            status: any;
            subject: any;
            ticket_no: any;
            updated_at: any;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    ticketDetail: (actor: Actor | null, id: string) => Promise<Record<string, unknown>>;
    setTicketStatus: (actor: Actor | null, id: string, status: string) => Promise<void>;
    redemptionsList: (actor: Actor | null, status?: string) => Promise<{
        created_at: any;
        customer: {
            customer_code: any;
            display_name: any;
        }[];
        id: any;
        reward: {
            name: any;
        }[];
        stars_spent: any;
        status: any;
    }[]>;
    setRedemptionStatus: (actor: Actor | null, id: string, status: 'fulfilled' | 'cancelled') => Promise<void>;
    referralsList: (actor: Actor | null) => Promise<{
        created_at: any;
        id: any;
        referee: {
            customer_code: any;
        }[];
        referrer: {
            customer_code: any;
        }[];
        rewarded_at: any;
    }[]>;
    subscriptionsList: (actor: Actor | null, params: Record<string, unknown>) => Promise<{
        items: {
            customer: {
                customer_code: any;
            }[];
            expires_at: any;
            id: any;
            starts_at: any;
            status: any;
            variant: {
                name: any;
                product: {
                    name: any;
                }[];
            }[];
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    broadcast(actor: Actor | null, input: unknown): Promise<{
        sent: number;
    }>;
    salesReport(actor: Actor | null, params: Record<string, unknown>): Promise<{
        daily: {
            day: string;
            orders: number;
            items: number;
            sales_satang: number;
            discount_satang: number;
            cost_satang: number;
        }[];
        products: {
            product_name: string;
            variant_name: string;
            quantity: number;
            sales_satang: number;
            cost_satang: number;
        }[];
        showCost: boolean;
    }>;
    /**
     * แถบสรุปยอดขาย 4 ช่องบนหน้ารายงาน (/admin/reports → GET /admin/reports/periods)
     * วันนี้ / สัปดาห์นี้ (เริ่มวันจันทร์ เหมือน Dashboard) / เดือนนี้ / สะสมทั้งหมด ตามเวลาไทย
     * ใช้ report_sales_daily ตัวเดียวกับรายงาน (นับเฉพาะออเดอร์ที่ชำระแล้ว ไม่รวมทดสอบ) เรียกครั้งเดียวตั้งแต่วันแรกของร้าน
     */
    salesPeriods(actor: Actor | null): Promise<{
        today: {
            sales_satang: number;
            orders: number;
            from: string;
        };
        week: {
            sales_satang: number;
            orders: number;
            from: string;
        };
        month: {
            sales_satang: number;
            orders: number;
            from: string;
        };
        total: {
            sales_satang: number;
            orders: number;
            from: string;
        };
        to: string;
    }>;
    staffList(actor: Actor | null): Promise<{
        user_id: string;
        role_code: string;
        granted_at: string;
        profile: {
            customer_code: string;
            display_name: string | null;
        };
    }[]>;
    grantRoleByCode(actor: Actor | null, customerCode: string, role: 'admin' | 'secretary' | 'staff', grant: boolean): Promise<void>;
    permissionMatrix(actor: Actor | null): Promise<{
        permissions: {
            code: string;
            description: string;
        }[];
        grants: {
            role_code: string;
            permission_code: string;
        }[];
    }>;
    setRolePermission(actor: Actor | null, role: string, permission: string, grant: boolean): Promise<void>;
};
