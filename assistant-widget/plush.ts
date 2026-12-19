// ใช้ร่วมกันในแชต React และวิดเจ็ตหน้าร้านที่ build.cjs ห่อด้วย Shadow DOM
import roster from "./supabase-function/crew.json";

export const crew = roster;
// rig = ตัวที่ขยับเป็นชิ้น (หู 2 ข้าง + เปลือกตา) แทนชั้นตาตามเมาส์/ท่าโบก · ตำแหน่งเป็น % ของรูปจัตุรัส
// ears: [x หูซ้าย, y หูซ้าย, x หูขวา, y หูขวา] จุดหมุนที่โคนหู · eye: [x กลางตา, y กลางตา, กว้าง, สูง]
// ตอนนี้ใช้กับตัวของ super admin (src/components/features/secretary/scarlet.ts)
export type Rig = { ears: number[]; eye: number[] };
export type Member = (typeof crew)[number] & { rig?: Rig };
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
    const rig = member.rig;
    if (rig) span(button, "aura"); // แสงออร่าเต้นเป็นจังหวะหลังตัว (plush.css .vz-aura)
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
    const normal = picture("normal", "");
    // ตัวแบบ rig ไม่มีรูปท่าโบก/แถบเลนส์ จึงไม่โหลด (กัน 404)
    const wave = rig ? undefined : picture("wave", "-wave");
    // แถบขนใต้แว่นและตำแหน่งตาจริงของแต่ละตัว วัดเป็น % ของรูปสี่เหลี่ยมจัตุรัส
    const lenses = rig ? undefined : picture("lenses", "-lenses");
    const eyes = rig ? undefined : picture("pupils", "");
    const [left, right, level, rx, ry] = member.eyes;
    if (rig) {
        doll.dataset.rig = "yes";
        // หูซ้าย/ขวาเป็นรูปแยก หมุนรอบโคนหู · --dir กลับทิศให้หูขวากระดิกออกด้านนอก
        const [lx, ly, rx2, ry2] = rig.ears;
        for (const [side, ox, oy, dir] of [["l", lx, ly, -1], ["r", rx2, ry2, 1]] as const) {
            const ear = picture("ear vz-ear-" + side, "-ear-" + side);
            ear.style.transformOrigin = ox + "% " + oy + "%";
            ear.style.setProperty("--dir", String(dir));
        }
        // เปลือกตาสีผิวที่ปิดลงมาตอนกะพริบ/หลับ
        const [x = 50, y = 25, w = 4, h = 3] = rig.eye;
        const blink = span(doll, "blink");
        Object.assign(blink.style, { left: x - w / 2 + "%", top: y - h / 2 + "%", width: w + "%", height: h + "%" });
        doll.style.setProperty("--level", y + "%");
    } else {
        const mask = [left, right]
            .map((x) => `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${level}%, black 80%, transparent)`)
            .join(",");
        doll.style.setProperty("--eyes", mask);
        doll.style.setProperty("--radius", rx + "%");
        doll.style.setProperty("--level", level + "%");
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

    // ตัวแบบ rig มีแค่รูปหลัก (หูโหลดตามมาได้) ส่วนตัวปกติรอชั้นตาและเลนส์ด้วย
    Promise.all(eyes && lenses ? [normal.decode(), eyes.decode(), lenses.decode()] : [normal.decode()])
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
                // ตัวแบบ rig: หูเอียงตามเมาส์ (plush.css .vz-ear ใช้ --look)
                if (!eyes) {
                    doll.style.setProperty("--look", Math.max(-1, Math.min(1, x / 160)).toFixed(2));
                    return;
                }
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
            [idle, reset, message, single, press].forEach(clearTimeout);
            cancelAnimationFrame(raf);
            button.replaceChildren();
        },
    };
}
