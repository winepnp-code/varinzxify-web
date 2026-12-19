// ใช้ร่วมกันในแชต React และวิดเจ็ตหน้าร้านที่ build.cjs ห่อด้วย Shadow DOM
import roster from "./supabase-function/crew.json";

export const crew = roster;
// vip = ตัวพิเศษนอก crew.json (เลดี้สการ์เล็ต ← src/components/features/secretary/scarlet.ts)
export type Member = (typeof crew)[number] & { vip?: boolean };
export const customerKey = "mj-char";
export const changeEvent = "vixie-character";

export function findMember(id: string | null) {
    return crew.find((member) => member.id === id) ?? crew[0]!;
}

export function readMember(key: string) {
    try {
        return findMember(localStorage.getItem(key));
    } catch {
        return crew[0]!;
    }
}

export function chooseMember(key: string, member: Member) {
    try {
        localStorage.setItem(key, member.id);
    } catch {
        // ยังเปลี่ยนตัวในหน้านี้ได้เมื่อเบราว์เซอร์ปิดการบันทึก
    }
    window.dispatchEvent(new CustomEvent(changeEvent, { detail: { key, id: member.id } }));
}

type PetOptions = {
    base?: string;
    open: () => void;
    drop?: (side: "left" | "right") => void;
    // ตัวที่วาดร่างเอง (mesh ของเลดี้สการ์เล็ต ← scarlet-rig.ts) แทนชั้นรูป ตา และท่าโบก
    // ร่างอ่านท่าจาก doll.dataset.pose / mood ที่ไฟล์นี้ตั้งให้
    body?: (doll: HTMLElement) => { destroy(): void };
};

export function mountPlush(button: HTMLButtonElement, member: Member, options: PetOptions) {
    const root = (options.base ?? "/assistant/") + "chars/" + member.id;
    const controller = new AbortController();
    const { signal } = controller;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const span = (parent: HTMLElement, cls: string) => {
        const el = document.createElement("span");
        el.className = "vz-" + cls;
        el.setAttribute("aria-hidden", "true");
        parent.appendChild(el);
        return el;
    };
    button.classList.add("vz-plush");
    // ร่างวาดเอง: มีออร่าเต้นหลังตัว (plush.css .vz-aura) และไม่โหลดรูปชั้นต่าง ๆ
    if (options.body) span(button, "aura");
    const doll = span(button, "doll");
    const picture = (cls: string, suffix: string) => {
        const img = new Image();
        img.className = "vz-" + cls;
        img.alt = "";
        img.draggable = false;
        img.src = root + suffix + ".webp";
        doll.appendChild(img);
        return img;
    };
    const body = options.body?.(doll);
    if (body) doll.dataset.rig = "yes";
    const normal = body ? undefined : picture("normal", "");
    const wave = body ? undefined : picture("wave", "-wave");
    // แถบขนใต้แว่นและตำแหน่งตาจริงของแต่ละตัว วัดเป็น % ของรูปสี่เหลี่ยมจัตุรัส
    const lenses = body ? undefined : picture("lenses", "-lenses");
    const eyes = body ? undefined : picture("pupils", "");
    const [left, right, level, rx, ry] = member.eyes;
    if (!body) {
        const mask = [left, right]
            .map((x) => `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${level}%, black 80%, transparent)`)
            .join(",");
        doll.style.setProperty("--eyes", mask);
        doll.style.setProperty("--level", level + "%");
        doll.style.setProperty("--radius", rx + "%");
        for (const x of [left, right]) {
            const lid = span(doll, "lid");
            lid.style.left = x + "%";
            lid.textContent = "🌀";
        }
    }
    const marks = span(doll, "marks");
    const speech = span(button, "speech");
    const sparks = span(button, "sparks");
    let idle: number,
        reset: number,
        message: number,
        single: number,
        press: number,
        raf = 0;
    let taps = 0,
        lastTap = 0,
        dizzyUntil = 0;
    let mood = "idle";
    let drag: { id: number; x: number; y: number; moved: boolean; held: boolean } | undefined;

    function say(text = "") {
        clearTimeout(message);
        speech.textContent = text;
        if (text)
            message = window.setTimeout(() => {
                speech.textContent = "";
            }, 1700);
    }

    function pose(state: string, duration = 0) {
        clearTimeout(reset);
        doll.dataset.pose = state;
        marks.textContent = state === "sleep" ? "Zzz" : state === "dizzy" ? "💫" : "";
        if (duration) reset = window.setTimeout(() => pose("rest"), duration);
    }

    function stayAwake() {
        clearTimeout(idle);
        idle = window.setTimeout(() => {
            if (!drag && mood !== "thinking" && !button.closest('[data-chat="open"]')) pose("sleep");
        }, 30000);
    }

    function scatter(symbols = member.fx) {
        if (reduced.matches) return;
        sparks.replaceChildren();
        for (let i = 0; i < 6; i++) {
            const flake = span(sparks, "flake");
            flake.textContent = symbols[i % symbols.length]!;
            flake.style.setProperty("--dx", (i - 2.5) * 19 + "px");
            flake.style.setProperty("--dy", -(42 + Math.random() * 42) + "px");
            flake.addEventListener("animationend", () => flake.remove(), { once: true });
        }
    }

    function setMood(next: string) {
        mood = next;
        doll.dataset.mood = next;
        stayAwake();
        if (next === "thinking") pose("rest");
        if (next === "happy") pose("wave", 1200);
    }

    // รอรูปหลัก ชั้นตา และเลนส์ (ร่างวาดเองพร้อมทันที)
    Promise.all(normal && eyes && lenses ? [normal.decode(), eyes.decode(), lenses.decode()] : [])
        .then(() => {
            if (!signal.aborted) doll.dataset.ready = "yes";
        })
        .catch(() => {}); // รูปหลักยังมีตาแม้แถบเลนส์โหลดไม่ได้
    wave
        ?.decode()
        .then(() => {
            if (signal.aborted) return;
            doll.dataset.wave = "yes";
            if (mood === "idle" && doll.dataset.pose === "rest") pose("wave", 1100);
        })
        .catch(() => {});
    pose("rest");
    stayAwake();

    // รอจังหวะที่สองก่อนเปิดแชต จิ้มรัวหรือเริ่มลากแล้วต้องไม่เปิด
    function tap() {
        const now = performance.now();
        if (now < dizzyUntil) return;
        taps = now - lastTap <= 330 ? taps + 1 : 1;
        lastTap = now;
        if (taps >= 5) {
            taps = 0;
            dizzyUntil = now + 1900;
            pose("dizzy", 1900);
            scatter(["💫", "⭐"]);
            say("โลกหมุนหรือเธอหมุนเรา~");
        } else if (taps >= 3) {
            pose("giggle", 1400);
            scatter(["💗", "✨"]);
            say(taps === 3 ? "งื้อออ จั๊กจี้~" : "จิ้มอีกทีคิดค่าขนมนะ");
        } else if (taps === 2) {
            pose("hop", 950);
            scatter();
            say(member.line);
        } else {
            if (doll.dataset.pose === "sleep") {
                say("ตื่นแล้ววว!");
                pose("hop", 800);
            } else pose("wave", 1000);
            single = window.setTimeout(() => {
                taps = 0;
                options.open();
            }, 330);
        }
    }

    button.addEventListener(
        "click",
        (e) => {
            // Enter / Space และโปรแกรมอ่านจอไม่ต้องรอนับครั้ง
            if (e.detail === 0) {
                clearTimeout(single);
                pose("wave", 1000);
                stayAwake();
                options.open();
            }
        },
        { signal },
    );
    button.addEventListener(
        "pointerdown",
        (e) => {
            if (e.button !== 0 || !e.isPrimary || drag) return;
            clearTimeout(single);
            clearTimeout(idle);
            button.setPointerCapture(e.pointerId);
            drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, held: false };
            press = window.setTimeout(() => {
                if (!drag || drag.moved) return;
                drag.held = true;
                taps = 0;
                pose("squish");
                say("ฮึบบบ…");
            }, 550);
        },
        { signal },
    );
    let rubX = 0,
        direction = 0,
        turns = 0,
        rubbed = 0,
        cooldown = 0;
    button.addEventListener(
        "pointermove",
        (e) => {
            if (drag) {
                if (drag.id !== e.pointerId) return;
                const dx = e.clientX - drag.x,
                    dy = e.clientY - drag.y;
                if (!drag.moved && Math.hypot(dx, dy) < 8) return;
                clearTimeout(press);
                if (!drag.moved) {
                    drag.moved = true;
                    taps = 0;
                    pose("rest");
                    say();
                }
                if (options.drop) {
                    button.dataset.drag = "yes";
                    button.style.translate = dx + "px " + dy + "px";
                }
                return;
            }
            if (e.pointerType !== "mouse" || Math.abs(e.clientX - rubX) < 6) return;
            const dir = Math.sign(e.clientX - rubX);
            rubX = e.clientX;
            const now = performance.now();
            if (now - rubbed > 750) turns = 0;
            if (dir !== direction) {
                turns++;
                direction = dir;
                rubbed = now;
            }
            if (turns >= 5 && now > cooldown && now > dizzyUntil) {
                turns = 0;
                cooldown = now + 2200;
                stayAwake();
                pose("giggle", 1500);
                say("ลูบอีกนิดได้ไหม~");
                scatter(["💕"]);
            }
        },
        { signal },
    );

    function finish(e: PointerEvent) {
        if (!drag || drag.id !== e.pointerId) return;
        const { moved, held } = drag;
        drag = undefined;
        clearTimeout(press);
        stayAwake();
        delete button.dataset.drag;
        button.style.translate = "";
        if (e.type !== "pointerup") {
            pose("rest");
            taps = 0;
            return;
        }
        if (moved) {
            options.drop?.(e.clientX < innerWidth / 2 ? "left" : "right");
        } else if (held) {
            pose("hop", 950);
            say("ปึ๋ง! ✨");
            scatter();
        } else tap();
    }
    button.addEventListener("pointerup", finish, { signal });
    button.addEventListener("pointercancel", finish, { signal });
    button.addEventListener("lostpointercapture", finish, { signal });
    button.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
    window.addEventListener(
        "pointermove",
        (e) => {
            if (drag || reduced.matches || e.pointerType !== "mouse" || doll.dataset.pose === "sleep") return;
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                const r = button.getBoundingClientRect();
                if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
                const x = e.clientX - r.left - r.width / 2;
                if (!eyes) return; // ร่างวาดเองตามเมาส์เอง
                const y = e.clientY - r.top - (r.height * level!) / 100;
                const length = Math.max(70, Math.hypot(x, y));
                eyes.style.translate = `${(x / length) * 0.95}% ${(y / length) * 0.65}%`;
            });
        },
        { signal },
    );

    return {
        setMood,
        say,
        destroy() {
            controller.abort();
            body?.destroy();
            [idle, reset, message, single, press].forEach(clearTimeout);
            cancelAnimationFrame(raf);
            button.replaceChildren();
        },
    };
}
