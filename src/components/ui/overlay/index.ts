/**
 * Overlay ทั้งหมดของเว็บ import จากที่เดียว: import { toast, confirm, Modal, Sheet, Tip, Popover } from "@/components/ui/overlay"
 *
 *   toast     → แจ้งผลชั่วคราว (หายเอง)                    toast-store.ts / toast.tsx
 *   confirm   → ถามยืนยันก่อนทำงาน (คืน true/false)          modal.tsx
 *   Modal     → กล่องกลางจอ                                  modal.tsx
 *   Sheet     → Drawer ขอบข้าง / Bottom Sheet ขอบล่าง         sheet.tsx
 *   Tip       → ป้ายอธิบายติดปุ่ม (ชี้เมาส์)                   tooltip.tsx
 *   Popover   → กล่องเล็กติดปุ่ม (กดเปิด)                     popover.tsx
 *
 * ตัวแสดงผล (Toaster, ConfirmHost, TooltipProvider) ติดตั้งไว้แล้วใน app/providers.tsx
 */
export { ConfirmHost, CloseButton, confirm, Modal, type ConfirmOptions, type ModalProps } from "./modal";
export { Popover, PopoverClose } from "./popover";
export { Sheet, SheetClose, type SheetProps } from "./sheet";
export { Toaster } from "./toast";
export { toast, type ToastOptions } from "./toast-store";
export { Tip, TooltipProvider } from "./tooltip";
