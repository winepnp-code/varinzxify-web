import { type Actor } from '../../common/guards/actor.guard';
/**
 * ราคาตัวแทนต่อแพ็กเกจ { variant_id: สตางค์ } คิดในฐานข้อมูลตัวเดียวกับที่ตัดเงินจริง (agent_prices → topup_agent_price)
 * ไม่ใช่ตัวแทน/แพ็กเกจไม่ได้ตั้งราคาตัวแทน = ไม่มีในผลลัพธ์ · ใช้ที่ตะกร้า (cart.service.ts) และหน้าสินค้า
 */
export declare function agentPrices(userId: string, variantIds: string[]): Promise<Record<string, number>>;
/** GET /products/:id/agent-prices ← หน้าสินค้าและหน้าฟอนต์ · คนที่ไม่ใช่ตัวแทนได้ {} */
export declare function productAgentPrices(actor: Actor | null, productId: string): Promise<Record<string, number>>;
