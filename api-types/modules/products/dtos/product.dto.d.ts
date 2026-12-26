import { z } from 'zod';
export declare const productListQuery: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    kind: z.ZodOptional<z.ZodEnum<{
        app: "app";
        bill: "bill";
        card: "card";
        font: "font";
        game: "game";
        mobile: "mobile";
    }>>;
    sort: z.ZodDefault<z.ZodEnum<{
        manual: "manual";
        newest: "newest";
        popular: "popular";
        price_asc: "price_asc";
        price_desc: "price_desc";
        rating: "rating";
    }>>;
    featured: z.ZodOptional<z.ZodCoercedBoolean<unknown>>;
    onSale: z.ZodOptional<z.ZodCoercedBoolean<unknown>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export type ProductListQuery = z.infer<typeof productListQuery>;
export declare const variantInput: z.ZodObject<{
    id: z.ZodOptional<z.ZodUUID>;
    code: z.ZodString;
    name: z.ZodString;
    account_type: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    duration_days: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    original_price_satang: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    sale_price_satang: z.ZodNumber;
    cost_price_satang: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    delivery_mode: z.ZodDefault<z.ZodEnum<{
        inventory: "inventory";
        manual: "manual";
        provider: "provider";
    }>>;
    delivery_template: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        fields: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            label: z.ZodString;
            required: z.ZodBoolean;
        }, z.core.$strip>>;
        text: z.ZodString;
    }, z.core.$strip>>>;
    provider_sku: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider_requires_server: z.ZodOptional<z.ZodBoolean>;
    stock_counter: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    low_stock_threshold: z.ZodDefault<z.ZodNumber>;
    devices: z.ZodDefault<z.ZodArray<z.ZodString>>;
    warranty: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    warranty_days: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    renewable: z.ZodDefault<z.ZodBoolean>;
    active: z.ZodDefault<z.ZodBoolean>;
    sort: z.ZodDefault<z.ZodNumber>;
    sale_type: z.ZodDefault<z.ZodEnum<{
        instant: "instant";
        made_to_order: "made_to_order";
        preorder: "preorder";
    }>>;
    lead_days_min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    lead_days_max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    form_template_id: z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
    rule_set_ids: z.ZodOptional<z.ZodArray<z.ZodUUID>>;
    expiry_mode: z.ZodOptional<z.ZodEnum<{
        fixed: "fixed";
        from_paid: "from_paid";
        none: "none";
    }>>;
    claim_days: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reseller_price_satang: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reseller_quota: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reseller_quota_period: z.ZodOptional<z.ZodEnum<{
        day: "day";
        month: "month";
    }>>;
    provider_connector_id: z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
}, z.core.$strip>;
export declare const productUpsert: z.ZodObject<{
    category_id: z.ZodUUID;
    slug: z.ZodString;
    name: z.ZodString;
    short_description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    icon: z.ZodOptional<z.ZodNullable<z.ZodUnion<readonly [z.ZodPipe<z.ZodLiteral<"">, z.ZodTransform<null, "">>, z.ZodString]>>>;
    kind: z.ZodDefault<z.ZodEnum<{
        app: "app";
        bill: "bill";
        card: "card";
        font: "font";
        game: "game";
        mobile: "mobile";
    }>>;
    requires_uid: z.ZodDefault<z.ZodBoolean>;
    status: z.ZodDefault<z.ZodEnum<{
        active: "active";
        archived: "archived";
        draft: "draft";
        out_of_stock: "out_of_stock";
    }>>;
    is_featured: z.ZodDefault<z.ZodBoolean>;
    api_enabled: z.ZodDefault<z.ZodBoolean>;
    sort: z.ZodDefault<z.ZodNumber>;
    variants: z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodUUID>;
        code: z.ZodString;
        name: z.ZodString;
        account_type: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        duration_days: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        original_price_satang: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        sale_price_satang: z.ZodNumber;
        cost_price_satang: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        delivery_mode: z.ZodDefault<z.ZodEnum<{
            inventory: "inventory";
            manual: "manual";
            provider: "provider";
        }>>;
        delivery_template: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            fields: z.ZodArray<z.ZodObject<{
                key: z.ZodString;
                label: z.ZodString;
                required: z.ZodBoolean;
            }, z.core.$strip>>;
            text: z.ZodString;
        }, z.core.$strip>>>;
        provider_sku: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        provider_requires_server: z.ZodOptional<z.ZodBoolean>;
        stock_counter: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        low_stock_threshold: z.ZodDefault<z.ZodNumber>;
        devices: z.ZodDefault<z.ZodArray<z.ZodString>>;
        warranty: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        warranty_days: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        renewable: z.ZodDefault<z.ZodBoolean>;
        active: z.ZodDefault<z.ZodBoolean>;
        sort: z.ZodDefault<z.ZodNumber>;
        sale_type: z.ZodDefault<z.ZodEnum<{
            instant: "instant";
            made_to_order: "made_to_order";
            preorder: "preorder";
        }>>;
        lead_days_min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        lead_days_max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        form_template_id: z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
        rule_set_ids: z.ZodOptional<z.ZodArray<z.ZodUUID>>;
        expiry_mode: z.ZodOptional<z.ZodEnum<{
            fixed: "fixed";
            from_paid: "from_paid";
            none: "none";
        }>>;
        claim_days: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        reseller_price_satang: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        reseller_quota: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        reseller_quota_period: z.ZodOptional<z.ZodEnum<{
            day: "day";
            month: "month";
        }>>;
        provider_connector_id: z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type ProductUpsert = z.infer<typeof productUpsert>;
/** กลุ่มที่จัดลำดับ: หมวดหนึ่ง หรือสินค้าแนะนำหน้าแรก (category_id = null) */
export declare const productReorder: z.ZodObject<{
    category_id: z.ZodNullable<z.ZodUUID>;
    ids: z.ZodArray<z.ZodUUID>;
}, z.core.$strip>;
/** ยกเลิกลำดับที่จัดเองของกลุ่ม (ต้องส่ง category_id เสมอ กันลืมแล้วไปล้างสินค้าแนะนำ) */
export declare const productOrderReset: z.ZodObject<{
    category_id: z.ZodNullable<z.ZodUUID>;
}, z.core.$strip>;
