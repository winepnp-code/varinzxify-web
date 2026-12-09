/**
 * ที่เก็บรายการ Toast (การแจ้งเตือนเด้งชั่วคราว)
 * - เรียกใช้ได้จากทุกไฟล์ฝั่งเบราว์เซอร์: toast.success("บันทึกแล้ว"), toast.error("..."), toast.promise(...)
 * - คนแสดงผล: <Toaster> (toast.tsx) ซึ่งติดตั้งไว้ใน app/providers.tsx
 * - ไม่ใช้ใน Server Component (ต้องเรียกจากเหตุการณ์ฝั่งผู้ใช้ เช่น กดปุ่ม)
 */

export type ToastKind = "success" | "error" | "info" | "warning" | "loading";

export interface ToastAction {
    label: string;
    onClick: () => void;
}

export interface ToastItem {
    id: number;
    kind: ToastKind;
    title: string;
    description?: string;
    action?: ToastAction;
    /** มิลลิวินาที (ไม่ใส่ = ใช้ค่าจากหลังบ้าน), Infinity = ค้างจนกว่าจะปิดเอง */
    duration?: number;
}

export interface ToastOptions {
    description?: string;
    action?: ToastAction;
    duration?: number;
    /** ใส่ id เดิม = อัปเดต toast ตัวเดิมแทนการเพิ่มใหม่ */
    id?: number;
}

/** แสดงพร้อมกันได้สูงสุดกี่อัน (เกินนี้อันเก่าสุดหายไป) */
const MAX_TOASTS = 4;

const EMPTY: ToastItem[] = [];
let items: ToastItem[] = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
    for (const l of listeners) l();
}

function push(kind: ToastKind, title: string, opts: ToastOptions = {}): number {
    const id = opts.id ?? nextId++;
    const item: ToastItem = {
        id,
        kind,
        title,
        description: opts.description,
        action: opts.action,
        // ตัวโหลดค้างไว้จนกว่างานจะเสร็จ
        duration: kind === "loading" ? Infinity : opts.duration,
    };
    const exists = items.some((t) => t.id === id);
    items = exists ? items.map((t) => (t.id === id ? item : t)) : [...items, item].slice(-MAX_TOASTS);
    emit();
    return id;
}

/** ปิด toast (ไม่ใส่ id = ปิดทั้งหมด) */
function dismiss(id?: number) {
    items = id === undefined ? [] : items.filter((t) => t.id !== id);
    emit();
}

/** ดึงข้อความ error ที่อ่านรู้เรื่องจากอะไรก็ได้ที่ถูกโยนมา */
function errorText(err: unknown): string {
    if (err instanceof Error && err.message) return err.message;
    if (typeof err === "string") return err;
    return "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
}

/**
 * ตัวเรียกใช้หลัก
 * toast("ข้อความ") = แบบข้อมูลทั่วไป
 */
export const toast = Object.assign((title: string, opts?: ToastOptions) => push("info", title, opts), {
    success: (title: string, opts?: ToastOptions) => push("success", title, opts),
    error: (title: string, opts?: ToastOptions) => push("error", title, opts),
    info: (title: string, opts?: ToastOptions) => push("info", title, opts),
    warning: (title: string, opts?: ToastOptions) => push("warning", title, opts),
    loading: (title: string, opts?: ToastOptions) => push("loading", title, opts),
    dismiss,
    /**
     * แสดง "กำลังทำ…" ระหว่างรอ แล้วเปลี่ยนเป็นสำเร็จ/ผิดพลาดเองเมื่อเสร็จ
     * ตัวอย่าง: toast.promise(save(), { loading: "กำลังบันทึก", success: "บันทึกแล้ว" })
     */
    promise<T>(
        work: Promise<T>,
        msg: { loading: string; success: string | ((v: T) => string); error?: string | ((e: unknown) => string) },
    ): Promise<T> {
        const id = push("loading", msg.loading);
        work.then(
            (v) => push("success", typeof msg.success === "function" ? msg.success(v) : msg.success, { id }),
            (e) =>
                push(
                    "error",
                    typeof msg.error === "function" ? msg.error(e) : (msg.error ?? errorText(e)),
                    { id },
                ),
        );
        return work;
    },
    /**
     * แจ้งผลจาก Server Action ที่คืน ActionResult ({ ok: true } หรือ { ok: false, message })
     * ดู app/actions/result.ts. ตัวอย่าง: toast.result(await saveSetting(...), "บันทึกแล้ว")
     * คืนค่า true ถ้าสำเร็จ (ใช้ทำต่อได้ เช่น router.refresh())
     */
    result(res: { ok: true } | { ok: false; message: string }, successText: string, opts?: ToastOptions): boolean {
        if (!res.ok) {
            push("error", res.message || "บันทึกไม่สำเร็จ", opts);
            return false;
        }
        push("success", successText, opts);
        return true;
    },
});

/**
 * ค่าทดลองชั่วคราว: หน้าตั้งค่าหลังบ้าน (ui-editor.tsx) ใช้พรีวิวตำแหน่ง/เวลาก่อนกดบันทึก
 * null = ใช้ค่าจริงจากหลังบ้าน
 */
export interface ToasterPreview {
    toast_position: "top" | "bottom" | "top-right" | "bottom-right";
    toast_duration: number;
}
let preview: ToasterPreview | null = null;
const previewListeners = new Set<() => void>();
export const toasterPreview = {
    set(v: ToasterPreview | null) {
        preview = v;
        previewListeners.forEach((l) => l());
    },
    subscribe(fn: () => void) {
        previewListeners.add(fn);
        return () => {
            previewListeners.delete(fn);
        };
    },
    get: () => preview,
    getServer: (): ToasterPreview | null => null,
};

/** สำหรับ <Toaster> ใช้ร่วมกับ useSyncExternalStore */
export const toastStore = {
    subscribe(fn: () => void) {
        listeners.add(fn);
        return () => {
            listeners.delete(fn);
        };
    },
    getSnapshot: () => items,
    // ต้องคืนค่าเดิมทุกครั้ง (ไม่สร้าง [] ใหม่) ไม่งั้น React วนเรนเดอร์ไม่จบ
    getServerSnapshot: () => EMPTY,
};
