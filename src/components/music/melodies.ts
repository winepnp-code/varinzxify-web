/**
 * ทะเบียนเมโลดี้ในตัว (แหล่งเพลง "melody") — setting music.melody เก็บ key ของที่นี่ (auto = ตามเครื่องดนตรี)
 * ทำนองแต่งเองสั้นๆ วนได้ (ไม่ใช่เพลงมีลิขสิทธิ์) · เสียงสร้างในเบราว์เซอร์ → melody-player.ts (Web Audio ไม่มีไฟล์)
 * ใช้ที่: instrument-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx (เลือกทำนอง + พรีวิว)
 * เขียนโน้ต: เลข MIDI (60 = โด กลาง) · ":2" = ยาว 2 จังหวะ · "-" = เว้น 1 จังหวะ
 * เพิ่มทำนองใหม่: เพิ่ม 1 รายการที่นี่ (ไม่ต้องแก้ API)
 */
export type MelodyVoice = "chime" | "piano" | "strings" | "horn" | "radio";

export interface MelodyDef {
    key: string;
    label: string;
    hint: string;
    voice: MelodyVoice;
    /** ความยาว 1 จังหวะ (มิลลิวินาที) */
    step: number;
    lead: string;
    bass: string;
}

export const MELODIES: MelodyDef[] = [
    {
        key: "lullaby",
        label: "กล่องดนตรีกล่อมนอน",
        hint: "กรุ๊งกริ๊งใสๆ ช้าๆ",
        voice: "chime",
        step: 280,
        lead: "79 - 76 - 77 79 81 - 79 - 76 - 74 - 72 - 74 - 76 - 77 - 79 - 76 - 74 - 72 - - -",
        bass: "48 - - - 55 - - - 53 - - - 48 - - - 50 - - - 55 - - - 53 - - - 48 - - -",
    },
    {
        key: "nocturne",
        label: "เปียโนยามค่ำ",
        hint: "นุ่มๆ อบอุ่น",
        voice: "piano",
        step: 300,
        lead: "69 72 76 - 74 72 71 - 72 76 81 - 79 77 76 - 77 76 74 - 72 74 76 - 74 72 71 - 69 - - -",
        bass: "45 - 52 - 45 - 52 - 41 - 48 - 41 - 48 - 38 - 45 - 43 - 50 - 40 - 47 - 45 - - -",
    },
    {
        key: "serenade",
        label: "ไวโอลินเซเรเนด",
        hint: "ยาวพลิ้ว โรแมนติก",
        voice: "strings",
        step: 360,
        lead: "76:2 77 79:3 - 77 76:2 74 72:3 - 74 76:2 77 79 81:2 79 77:2 76:4 - -",
        bass: "48:4 53:4 55:4 48:4 50:4 55:4 53:4 48:2 - -",
    },
    {
        key: "foxtrot",
        label: "แผ่นเสียงฟ็อกซ์ทร็อต",
        hint: "จังหวะเต้นรำยุคเก่า",
        voice: "horn",
        step: 240,
        lead: "67 - 71 74 - 72 71 - 69 - 72 76 - 74 72 - 71 - 74 79 - 77 76 - 74 72 71 69 67 - - -",
        bass: "43 - 50 - 43 - 50 - 45 - 52 - 45 - 52 - 47 - 50 - 47 - 50 - 43 - 50 - 43 - - -",
    },
    {
        key: "lofi",
        label: "โลไฟสบายๆ",
        hint: "ฟังเพลินระหว่างเลือกของ",
        voice: "piano",
        step: 340,
        lead: "64 - 67 71 - 69 67 - 64 - 62 - 64 - - - 65 - 69 72 - 71 69 - 67 - 65 64 62 - - -",
        bass: "40 - - - 40 - - - 45 - - - 45 - - - 41 - - - 41 - - - 43 - - - 43 - - -",
    },
    {
        key: "swing",
        label: "วิทยุสวิง",
        hint: "สนุก กระฉับกระเฉง",
        voice: "radio",
        step: 220,
        lead: "72 76 79 76 81 - 79 - 77 - 76 74 72 - - - 74 77 81 77 83 - 81 - 79 - 77 76 74 - - -",
        bass: "48 - 55 - 48 - 55 - 45 - 52 - 45 - 52 - 50 - 57 - 50 - 57 - 43 - 50 - 43 - 47 -",
    },
    {
        key: "waltz",
        label: "วอลซ์ตัวโน้ต",
        hint: "จังหวะ 3 สดใส",
        voice: "chime",
        step: 260,
        lead: "72 - - 76 - 79 84 - - 83 - 81 79 - - 77 - 76 74 - - 77 - 76 72 - - - - -",
        bass: "48 - - 55 - - 48 - - 55 - - 53 - - 55 - - 50 - - 55 - - 48 - - - - -",
    },
];

/** ทำนองคู่ของเครื่องดนตรีแต่ละแบบ (ใช้เมื่อ melody = auto) */
const BY_INSTRUMENT: Record<string, string> = {
    gramophone: "foxtrot",
    record: "lofi",
    piano: "nocturne",
    violin: "serenade",
    radio: "swing",
    musicbox: "lullaby",
    clef: "waltz",
    fox: "lullaby",
};

/** หาทำนองจากค่าตั้ง · auto/ไม่รู้จัก → ทำนองคู่ของเครื่องดนตรี */
export function resolveMelody(melody: string | undefined, instrument: string | undefined): MelodyDef {
    return (
        MELODIES.find((m) => m.key === melody) ??
        MELODIES.find((m) => m.key === BY_INSTRUMENT[instrument ?? ""]) ??
        MELODIES[0]!
    );
}
