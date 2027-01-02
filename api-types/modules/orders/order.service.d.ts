import { type Actor } from '../../common/guards/actor.guard';
import type { CartOwner } from '../cart/types/cart.type';
import type { CheckoutResult, OrderView } from './types/order.type';
export declare const orderService: {
    /** ตะกร้า → คำสั่งซื้อ (ราคา/ส่วนลด/จองสต๊อกในฐานข้อมูล transaction เดียว) → เริ่มชำระเงิน */
    checkout(actor: Actor, owner: CartOwner, input: unknown): Promise<CheckoutResult>;
    /** สแกนจ่าย (modules/scan-pay): ตะกร้า → คำสั่งซื้อรอจ่ายด้วยยอดเงิน (จองราคา/สต๊อก) ยังไม่ตัดเงิน · ผู้เรียกล้างตะกร้าเองเมื่อได้ QR */
    hold(actor: Actor, owner: CartOwner, input: unknown): Promise<string>;
    /** หน้า /payment ใช้ order id (UUID สุ่ม เดาไม่ได้) เป็นสิทธิ์เข้าถึงชั่วคราว — คืนเฉพาะข้อมูลที่จำเป็นต่อการจ่าย */
    paymentStatus(orderId: string): Promise<{
        order_no: string;
        status: import("../../database").OrderStatus;
        amount_satang: number;
        reserved_until: string | null;
        payment: {
            id: string;
            method: string;
            status: string;
            qr_url: string | null;
            authorize_uri: string | null;
            expires_at: string | null;
        } | null;
        /** สแกนจ่ายค้างอยู่ → หน้าเว็บพาไป /pay/[id] (เปิดดูได้เฉพาะเจ้าของ) */
        scan_id: string | null;
    }>;
    /** กดซ้ำหลังเน็ตหลุด (key เดิม) แต่ตัดเงินสำเร็จไปแล้ว → คำสั่งซื้อเดิม ไม่หักเงินซ้ำ · ยังไม่เคยจ่าย = null ← order.controller */
    alreadyPaid(actor: Actor, owner: CartOwner, input: unknown): Promise<CheckoutResult | null>;
    getForActor(actor: Actor | null, orderId: string): Promise<OrderView>;
    /** ออเดอร์เก่าของผู้ซื้อแบบไม่สมัครสมาชิก (ตอนนี้ต้องล็อกอินก่อนซื้อ) ตรวจสถานะด้วยเลขคำสั่งซื้อ + อีเมล */
    lookup(input: unknown, ip: string): Promise<Omit<OrderView & {
        user_id: string | null;
    }, "user_id">>;
    listMine(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: Omit<OrderView & {
            user_id: string | null;
        }, "user_id">[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    listAdmin(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: {
            id: string;
            order_no: string;
            kind: OrderView['kind'];
            email: string;
            status: OrderView['status'];
            amount_satang: number;
            cost_satang: number;
            payment_method: string;
            created_at: string;
            paid_at: string | null;
            items: {
                name: string;
                quantity: number;
                group: "app" | "discord" | "font" | "line" | "robux" | "topup";
            }[];
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
};
