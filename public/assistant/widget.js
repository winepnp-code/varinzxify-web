/*! VARINZXIFY Vixie Crew · สร้างด้วย node assistant-widget/build.cjs */
(function () {
    if (document.getElementById("vixie-assistant")) return;
    const script = document.currentScript;
    const BASE = script?.dataset.base || new URL(".", script.src).href;
    const host = document.createElement("div");
    host.id = "vixie-assistant";
    document.body.appendChild(host);
    const R = host.attachShadow({mode:"open"});
    R.innerHTML = "<style>#mj-box.open{display:flex}\n  .mj-head{background:var(--soft);padding:12px 16px;display:flex;align-items:center;gap:10px;border-bottom:2px solid var(--ink)}\n  .mj-head b{flex:1}\n  .mj-head .mj-tools button{font-size:17px;padding:2px 4px}\n  .mj-panel{display:none;flex-wrap:wrap;gap:6px;padding:10px 12px;border-bottom:2px solid var(--soft);background:#fcfbff}\n  .mj-panel.show{display:flex}\n  .mj-panel .who{width:58px;border:2px solid #eee;border-radius:12px;background:#fff;cursor:pointer;padding:2px;font:inherit;font-size:10px;line-height:1.2}\n  .mj-panel .who.on{border-color:var(--accent);background:var(--soft)}\n  .mj-panel .who img{width:100%;height:50px;object-fit:contain;display:block}\n  .chip-link{display:inline-block;font-size:12px;border:1.5px solid var(--ink);border-radius:99px;padding:3px 10px;color:var(--ink);text-decoration:none;background:#fff}\n  .chip-link:hover{background:var(--soft)}\n  .mj-panel .ttl{width:100%;font-size:12px;font-weight:600;margin-bottom:2px}\n  .chip-link[aria-pressed=true]{background:var(--ink);color:#fff}\n  button.chip-link{font:inherit;font-size:12px;cursor:pointer}\n  .mj-tools [hidden]{display:none}\n  .m.links{background:none;padding:0;display:flex;flex-wrap:wrap;gap:6px}\n  .mj-head button{border:0;background:none;font-size:20px;cursor:pointer;color:var(--ink)}\n  .mj-status{font-size:12px;opacity:.7}\n  #mj-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}\n  .m{max-width:80%;padding:9px 13px;border-radius:14px;line-height:1.5;font-size:14px;white-space:pre-line}\n  .m.u{align-self:flex-end;background:#cfe0ff}\n  .m.b{align-self:flex-start;background:var(--soft)}\n  .m.sys{align-self:center;background:#fff4e6;font-size:12px}\n  .quick{display:flex;gap:6px;flex-wrap:wrap;padding:0 14px 8px}\n  .quick button{font:inherit;font-size:12px;border:1.5px solid var(--accent);color:var(--accent);background:#fff;border-radius:99px;padding:4px 10px;cursor:pointer}\n  form{display:flex;gap:8px;padding:10px;border-top:2px solid var(--soft)}\n  form input{flex:1;font:inherit;border:2px solid #ddd;border-radius:12px;padding:8px 12px}\n  form button{font:inherit;border:0;background:var(--accent);color:#fff;border-radius:12px;padding:0 16px;cursor:pointer}\n  :host{all:initial;font-family:Prompt,system-ui,sans-serif;--ink:#352740;--card:#fff;--soft:#f5effc;--foreground:var(--ink);--accent:#7348a6;--primary:var(--accent);color:var(--ink)}\n  :host([hidden]),[hidden]{display:none!important}\n  *{box-sizing:border-box}\n  button,input{font-family:inherit;color:inherit}\n  button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:1px}\n  #mj{--size:112px;--bottom:max(16px,env(safe-area-inset-bottom));--edge:72px;--margin:14px}\n  #mj-dock{position:fixed;z-index:45;right:var(--edge);bottom:var(--bottom);width:var(--size);height:var(--size)}\n  #mj[data-side=left] #mj-dock{right:auto;left:var(--margin)}\n  #mj-launcher{width:100%;height:100%;touch-action:none}\n  #mj-launcher[data-drag]{cursor:grabbing;z-index:2}\n  #mj-launcher .vz-speech{left:auto;right:-10px;translate:none}\n  #mj[data-side=left] .vz-speech{left:-6px;right:auto}\n  #mj[data-chat=open] .vz-speech{display:none}\n  #mj-fold{position:absolute;top:0;right:-8px;width:26px;height:26px;border-radius:50%;border:1px solid #ded2ef;cursor:pointer;background:var(--card);box-shadow:0 1px 5px #34254c1a;font-size:16px;line-height:1}\n  #mj[data-folded=yes] #mj-dock{width:44px;height:44px}\n  #mj[data-folded=yes] #mj-fold{inset:0;width:100%;height:100%;font-size:21px}\n  #mj[data-folded=yes] #mj-launcher{display:none}\n  #mj-box{position:fixed;bottom:calc(var(--bottom) + var(--size) + 12px);right:var(--margin);width:372px;max-width:calc(100vw - 28px);height:min(510px,calc(100dvh - var(--bottom) - var(--size) - 30px));border:1px solid #e6d9f3;box-shadow:0 10px 50px #30204730;background:var(--card);border-radius:24px;display:none;flex-direction:column;overflow:hidden;z-index:46;line-height:1.45}\n  #mj[data-side=left] #mj-box{right:auto;left:var(--margin)}\n  #mj-box.open{display:flex}\n  .mj-head{background:var(--soft);padding:10px;display:flex;align-items:center;gap:6px}\n  .mj-head b{font-weight:600;font-size:14px}\n  .mj-tools{display:flex;margin-left:auto}\n  .mj-head button{width:31px;height:36px;font-size:16px;padding:0}\n  #mj-close{font-size:23px}\n  #mj-face{width:38px;height:38px;object-fit:contain}\n  #mj-status{font-size:11px}\n  #mj-who.show{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}\n  #mj-who .who{width:100%;font-size:12px;padding:4px}\n  #mj-who .who img{height:52px}\n  #mj-who{max-height:56%}\n  .mj-panel{overflow:auto;max-height:50%;flex-shrink:0}\n  #mj-log{min-height:32px}\n  .quick{flex-wrap:nowrap;overflow:auto;scrollbar-width:none;flex-shrink:0}\n  .quick button{white-space:nowrap;padding:5px 10px}\n  #mj-box:has(.mj-panel.show) .quick{display:none}\n  #mj-form input{flex:1;min-width:0;font-size:16px;background:var(--card);padding:8px 10px}\n  #mj-form button{padding:0 12px}\n  .m{overflow-wrap:anywhere}\n  @media(max-width:1023px){\n    #mj{--size:80px;--bottom:max(86px,calc(76px + env(safe-area-inset-bottom)))}\n    #mj[data-buy=yes]{--bottom:calc(158px + env(safe-area-inset-bottom))}\n    #mj-fold{width:28px;height:28px;right:-13px;top:-8px}\n    #mj-box{bottom:calc(var(--bottom) + var(--size) + 6px)}\n    #mj-face{display:none}\n  }\n  @media(max-width:370px){\n    .mj-head button{width:26px}\n    .mj-head{gap:2px}\n    .mj-head b{font-size:12px}\n  }\n  @media(max-height:680px),(max-width:1023px){\n    #mj[data-chat=open] #mj-dock{visibility:hidden}\n    #mj-box{bottom:calc(10px + var(--keyboard,0px));height:min(520px,calc(var(--view-height,100dvh) - 20px))}\n  }\n  @media(max-height:390px){.quick{display:none}}\n/* ตุ๊กตาในแชตและปุ่มลอยใช้ชั้นภาพเดียวกัน */\n.vz-plush {\n    display: block;\n    position: relative;\n    isolation: isolate;\n    aspect-ratio: 1;\n    padding: 0;\n    border: 0;\n    cursor: pointer;\n    user-select: none;\n    -webkit-touch-callout: none;\n    touch-action: manipulation;\n    background: transparent;\n    container-type: inline-size;\n    -webkit-tap-highlight-color: transparent;\n}\n.vz-plush:focus-visible { outline: 3px solid var(--primary, var(--accent)); outline-offset: 3px; border-radius: 20%; }\n.vz-plush * { position: absolute; display: block; pointer-events: none; }\n.vz-doll, .vz-doll img, .vz-sparks { inset: 0; width: 100%; height: 100%; }\n.vz-doll {\n    transform-origin: 50% 92%;\n    animation: vz-breathe 3.8s ease-in-out infinite;\n    filter: drop-shadow(0 3px 2px rgb(55 34 48 / 12%));\n}\n.vz-doll .vz-wave, .vz-doll .vz-lenses, .vz-doll .vz-pupils, .vz-doll .vz-lid { display: none; }\n.vz-doll[data-pose=wave][data-wave] .vz-normal { visibility: hidden; }\n.vz-doll[data-pose=wave][data-wave] .vz-wave { display: block; }\n.vz-doll[data-pose=wave] { animation: vz-welcome 1s ease-out; }\n.vz-doll[data-mood=thinking] { animation: vz-think 1.7s ease-in-out infinite; }\n.vz-doll[data-pose=sleep] { animation: vz-nap 3.3s ease-in-out infinite; }\n.vz-doll[data-pose=dizzy] { animation: vz-dizzy .4s ease-in-out 4; }\n.vz-doll[data-pose=squish] { transform: scale(1.08,.82); transition: transform .2s; animation: none; }\n.vz-doll[data-pose=hop] { animation: vz-pop .68s ease-out; }\n.vz-doll[data-pose=giggle] { animation: vz-giggle .4s ease-in-out 3; }\n.vz-doll[data-pose=giggle]::after {\n    content: \"\"; position: absolute; inset: 0;\n    background: radial-gradient(ellipse 7% 4% at 37% calc(var(--level) + 6%), #ff6b8d90, transparent),\n                radial-gradient(ellipse 7% 4% at 63% calc(var(--level) + 6%), #ff6b8d90, transparent);\n}\n@supports (mask-image: radial-gradient(black, transparent)) {\n    .vz-doll[data-ready] .vz-lenses, .vz-doll[data-ready] .vz-pupils {\n        display: block;\n        mask-image: var(--eyes);\n        transition: translate .09s ease-out;\n    }\n    .vz-doll[data-ready] .vz-lenses {\n        object-fit: fill;\n        box-sizing: border-box;\n        /* แถบเลนส์ถูกขยายในกรอบ 50% × 16% โดยพิกัดมาสก์ยังอิงรูปเต็ม */\n        padding: calc(var(--level) - 8%) 25% calc(92% - var(--level));\n    }\n    .vz-doll[data-ready]:is([data-pose=sleep], [data-pose=dizzy], [data-pose=giggle]) .vz-pupils { display: none; }\n    .vz-doll[data-ready]:is([data-pose=sleep], [data-pose=giggle], [data-pose=dizzy]) .vz-lid {\n        display: block; width: calc(var(--radius) * 1.6); height: 4%; translate: -50% -50%;\n        top: var(--level); border-radius: 50%; border-bottom: max(1.4px, 1.5cqw) solid #40272b;\n        font-size: 0; filter: drop-shadow(0 0 1px #fff9);\n    }\n    .vz-doll[data-ready][data-pose=giggle] .vz-lid { rotate: 180deg; }\n    .vz-doll[data-ready][data-pose=dizzy] .vz-lid {\n        height: auto; width: auto; font: 9cqw/1 sans-serif; border: 0; animation: vz-spin .68s linear infinite;\n    }\n}\n/* ตัวแบบ rig (เลดี้สการ์เล็ต ของ super admin): หูกระดิก · ตากะพริบ · ออร่าเต้น ← plush.ts mountPlush */\n.vz-aura {\n    inset: 6% 18% 2%; z-index: -1; border-radius: 50%;\n    background: radial-gradient(closest-side, rgb(255 45 110 / 34%), transparent);\n    animation: vz-aura 3.2s ease-in-out infinite;\n}\n.vz-doll .vz-ear {\n    display: block;\n    /* rotate = ท่ากระดิก (keyframes) · transform = เอียงตามเมาส์ (--look จาก plush.ts) */\n    transform: rotate(calc(var(--look, 0) * 5deg));\n    transition: transform .25s ease-out;\n    animation: vz-ear 4.6s ease-in-out infinite;\n}\n.vz-doll .vz-ear-r { animation-duration: 5.4s; animation-delay: -2.3s; }\n.vz-doll:is([data-pose=hop], [data-pose=giggle], [data-pose=wave]) .vz-ear { animation: vz-flick .32s ease-in-out 3; }\n.vz-doll[data-mood=thinking] .vz-ear-l { animation: none; rotate: -12deg; }\n.vz-doll[data-pose=sleep] .vz-ear { animation: none; rotate: calc(var(--dir) * -16deg); }\n.vz-doll[data-pose=squish] .vz-ear { animation: none; rotate: calc(var(--dir) * -24deg); }\n.vz-doll[data-pose=dizzy] .vz-ear { animation: vz-flick .2s linear 9; }\n.vz-blink {\n    transform-origin: 50% 0; scale: 1 0; border-radius: 45% 45% 50% 50%;\n    background: #fdd0d4; border-bottom: max(1px, .9cqw) solid #3a1d24;\n    animation: vz-blink 4.2s ease-in-out infinite;\n}\n.vz-doll:is([data-pose=sleep], [data-pose=giggle], [data-pose=dizzy]) .vz-blink { animation: none; scale: 1; }\n@keyframes vz-aura { 50% { opacity: .55; scale: 1.06; } }\n@keyframes vz-ear { 0%, 80%, 100% { rotate: 0deg; } 84% { rotate: calc(var(--dir) * -10deg); } 88% { rotate: calc(var(--dir) * 3deg); } 92% { rotate: calc(var(--dir) * -5deg); } 96% { rotate: 0deg; } }\n@keyframes vz-flick { 50% { rotate: calc(var(--dir) * -12deg); } }\n@keyframes vz-blink { 0%, 92%, 100% { scale: 1 0; } 95% { scale: 1 1; } }\n.vz-marks { right: 7%; top: 0; font: bold 16cqw/1.2 system-ui; color: #614389; text-shadow: 0 0 3px white; }\n.vz-speech:not(:empty) {\n    box-sizing: border-box; bottom: 100%; left: 50%; translate: -50% 0; z-index: 2;\n    background: var(--card, white); color: var(--foreground, var(--ink)); border-radius: 16px;\n    width: max-content; max-width: min(180px, 60vw); padding: 6px 12px; box-shadow: 0 3px 18px rgb(48 27 66 / 18%);\n    text-align: center; font: 500 13px/1.5 Prompt, sans-serif;\n}\n.vz-flake { left: 45%; top: 44%; animation: vz-burst .9s ease-out forwards; font-size: 17px; }\n@keyframes vz-burst { from { transform: scale(.3); } to { transform: translate(var(--dx),var(--dy)) rotate(24deg); opacity: 0; } }\n@keyframes vz-spin { to { rotate: 1turn; } }\n@keyframes vz-breathe { 50% { transform: translateY(-2%) rotate(1deg); } }\n@keyframes vz-welcome { 25%,70% { transform: rotate(-6deg); } 50% { transform: rotate(4deg); } }\n@keyframes vz-think { 50% { transform: rotate(6deg); } }\n@keyframes vz-nap { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(-8deg) translateY(3%); } }\n@keyframes vz-dizzy { 25% { transform: rotate(9deg); } 75% { transform: rotate(-9deg); } }\n@keyframes vz-giggle { 30% { transform: rotate(4deg) translateY(-3%); } 70% { transform: rotate(-4deg); } }\n@keyframes vz-pop { 25% { transform: translateY(-12%); } 55% { transform: translateY(0); } 75% { transform: translateY(-5%); } }\n@media (prefers-reduced-motion: reduce) {\n    .vz-plush * { animation: none !important; transition: none !important; transform: none !important; }\n    .vz-doll .vz-pupils { translate: none !important; }\n}\n</style><div id=\"mj\" data-state=\"idle\">\n  <div id=\"mj-box\" role=\"dialog\" aria-label=\"แชตกับน้องผู้ช่วย\">\n    <div class=\"mj-head\">\n      <img id=\"mj-face\" alt=\"\">\n      <div><b id=\"mj-name\">น้องผู้ช่วย</b><div class=\"mj-status\" id=\"mj-status\">พักผ่อนอยู่</div></div>\n      <span style=\"flex:1\"></span>\n      <span class=\"mj-tools\"><button id=\"mj-who-btn\" title=\"เลือกผู้ช่วย\" aria-label=\"เลือกผู้ช่วย\">🎭</button><button id=\"mj-fx-btn\" title=\"เอฟเฟกต์หน้าเว็บ\" aria-label=\"เอฟเฟกต์หน้าเว็บ\" hidden>✨</button><button id=\"mj-call-btn\" title=\"ช่องทางติดต่อ\" aria-label=\"ช่องทางติดต่อ\" hidden>📞</button><button id=\"mj-menu-btn\" title=\"ทางลัด\" aria-label=\"ทางลัด\">☰</button></span>\n      <button id=\"mj-close\" aria-label=\"ปิด\">×</button>\n    </div>\n    <div class=\"mj-panel\" id=\"mj-who\"></div>\n    <div class=\"mj-panel\" id=\"mj-menu\"></div>\n    <div class=\"mj-panel\" id=\"mj-fxp\"></div>\n    <div class=\"mj-panel\" id=\"mj-call\"></div>\n    <div id=\"mj-log\" role=\"log\"></div>\n    <div class=\"quick\" id=\"mj-quick\"></div>\n    <label id=\"mj-consent\" hidden style=\"font-size:12px;padding:4px 12px\"><input id=\"mj-ai\" type=\"checkbox\"> อนุญาตให้ AI ของร้านช่วยตอบเมื่อคู่มือไม่พอ</label>\n    <form id=\"mj-form\">\n      <input maxlength=\"1000\" id=\"mj-in\" aria-label=\"ข้อความถึงผู้ช่วย\" placeholder=\"พิมพ์ข้อความถึงน้องผู้ช่วย…\" autocomplete=\"off\">\n      <button>ส่ง</button>\n    </form>\n  </div>\n  <div id=\"mj-dock\">\n    <button type=\"button\" id=\"mj-launcher\" aria-controls=\"mj-box\" aria-expanded=\"false\"></button>\n    <button type=\"button\" id=\"mj-fold\"></button>\n  </div>\n</div>";
// ใช้ร่วมกันในแชต React และวิดเจ็ตหน้าร้านที่ build.cjs ห่อด้วย Shadow DOM
const roster = [
  {"id":"duckscarf","name":"หนูน้อยซันนี่","en":"Little Sunny","kind":"เป็ดส้ม","vibe":"เป็ดน้อยสดใส ชอบแจกกำลังใจ","fx":["🍊","🌼"],"line":"รับส้มสักลูก เพิ่มพลังยิ้มไหมคะ","eyes":[45.03,60.91,40.61,3.85,3.9]},
  {"id":"goose","name":"มาดามลูซี่","en":"Madame Lucy","kind":"ห่านลาเวนเดอร์","vibe":"ห่านสาวหรู สุภาพ ขี้เล่นอย่างมีชั้นเชิง","fx":["💜","✨"],"line":"เบามือหน่อยค่ะ เดี๋ยวหมวกมาดามเอียง~","eyes":[43.46,58.61,22.01,4.45,3.65]},
  {"id":"dancecat","name":"ดีว่ารูบี้","en":"Diva Ruby","kind":"แมวนักเต้น","vibe":"แมวนักเต้นมั่นใจ ชอบดนตรี ชวนสนุก","fx":["🪙","🎵"],"line":"จิ้มเป็นจังหวะเลย มาเต้นกันค่ะ!","eyes":[44.06,58.98,22.79,4.45,3.7]},
  {"id":"cow","name":"คุณนายมอคค่า","en":"Madam Mocha","kind":"วัวนม","vibe":"วัวนมเจ้าแม่แฟชั่น ชอบไข่มุก ใจเย็น จัดระเบียบเก่ง","fx":["🫧","💗"],"line":"อุ๊ย! เกือบทำไข่มุกคุณนายหล่นแล้วค่ะ","eyes":[42.27,57.87,28.45,3.65,3.4]},
  {"id":"tomatocat","name":"น้องเชอร์รี่","en":"Little Cherry","kind":"แมวมะเขือเทศ","vibe":"ลูกแมวขี้อ้อน เขินง่าย ชอบมะเขือเทศ","fx":["🍅","💗"],"line":"แก้มแดงกว่ามะเขือเทศแล้วน้า","eyes":[41.39,58.93,30.7,5.05,4.15]},
  {"id":"clover","name":"น้องลัคกี้","en":"Little Lucky","kind":"เพนกวินโคลเวอร์","vibe":"เพนกวินนำโชค อบอุ่น มองโลกในแง่ดี","fx":["🍀","✨"],"line":"แปะความโชคดีให้หนึ่งใบ!","eyes":[41.02,59.25,39.09,3.4,3.8]},
  {"id":"bouquet","name":"มิสเดซี่","en":"Miss Daisy","kind":"เป็ดถือดอกไม้","vibe":"เป็ดสาวร้านดอกไม้ อ่อนโยน ร่าเริง","fx":["🌸","🌼"],"line":"ให้ดอกไม้ แลกกับรอยยิ้มนะคะ","eyes":[42.4,57.87,33.15,2.8,3.05]},
  {"id":"alpaca","name":"เลดี้โคโค่","en":"Lady Coco","kind":"อัลปากา","vibe":"อัลปากาสาวแว่นดอกไม้ ช่างจินตนาการ รักผีเสื้อ","fx":["🦋","🌼"],"line":"อ๊ะ ผีเสื้อบินออกจากผมแล้ว!","eyes":[41.85,58.15,32.6,3.7,3.95]},
  {"id":"pearl","name":"คุณหนูเจสซิก้า","en":"Miss Jessica","kind":"เป็ดหมวกฟาง","vibe":"เป็ดสาวหมวกฟาง นุ่มนวล ช่างเอาใจใส่ รักการจิบน้ำชา","fx":["🫧","🪷"],"line":"คุณหนูจองที่ริมสระบัวให้แล้วนะคะ","eyes":[41.44,58.7,30.11,3.25,3.25]}
];

const crew = roster;
// rig = ตัวที่ขยับเป็นชิ้น (หู 2 ข้าง + เปลือกตา) แทนชั้นตาตามเมาส์/ท่าโบก · ตำแหน่งเป็น % ของรูปจัตุรัส
// ears: [x หูซ้าย, y หูซ้าย, x หูขวา, y หูขวา] จุดหมุนที่โคนหู · eye: [x กลางตา, y กลางตา, กว้าง, สูง]
// ตอนนี้ใช้กับตัวของ super admin (src/components/features/secretary/scarlet.ts)


const customerKey = "mj-char";
const changeEvent = "vixie-character";

function findMember(id               ) {
    return crew.find((member) => member.id === id) ?? crew[0] ;
}

function readMember(key        ) {
    try {
        return findMember(localStorage.getItem(key));
    } catch {
        return crew[0] ;
    }
}

function chooseMember(key        , member        ) {
    try {
        localStorage.setItem(key, member.id);
    } catch {
        // ยังเปลี่ยนตัวในหน้านี้ได้เมื่อเบราว์เซอร์ปิดการบันทึก
    }
    window.dispatchEvent(new CustomEvent(changeEvent, { detail: { key, id: member.id } }));
}







function mountPlush(button                   , member        , options            ) {
    const root = (options.base ?? "/assistant/") + "chars/" + member.id;
    const controller = new AbortController();
    const { signal } = controller;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const span = (parent             , cls        ) => {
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
    const picture = (cls        , suffix        ) => {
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
        for (const [side, ox, oy, dir] of [["l", lx, ly, -1], ["r", rx2, ry2, 1]]         ) {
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
    let idle        ,
        reset        ,
        message        ,
        single        ,
        press        ,
        raf = 0;
    let taps = 0,
        lastTap = 0,
        dizzyUntil = 0;
    let mood = "idle";
    let drag                                                                                 ;

    function say(text = "") {
        clearTimeout(message);
        speech.textContent = text;
        if (text)
            message = window.setTimeout(() => {
                speech.textContent = "";
            }, 1700);
    }

    function pose(state        , duration = 0) {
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
            flake.textContent = symbols[i % symbols.length] ;
            flake.style.setProperty("--dx", (i - 2.5) * 19 + "px");
            flake.style.setProperty("--dy", -(42 + Math.random() * 42) + "px");
            flake.addEventListener("animationend", () => flake.remove(), { once: true });
        }
    }

    function setMood(next        ) {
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

    function finish(e              ) {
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
                const y = e.clientY - r.top - (r.height * level ) / 100;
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

const SHOP = {
  api: "/api/store-assistant",
  quick:["มีสินค้าอะไรบ้าง","สะสมดาวยังไง","แจ้งเคลมยังไง","เติมเกมได้ไหม"]
};
const $ = id => R.getElementById(id);
const container = $("mj"), box = $("mj-box"), launch = $("mj-launcher"), fold = $("mj-fold");
const statusText = { idle:"พร้อมช่วยค่ะ", thinking:"กำลังอ่าน…", typing:"กำลังพิมพ์…", waiting:"รอฟังอยู่นะ", done:"ตอบแล้วค่ะ" };
let pet, curChar, idleTimer;
function setState(state) {
  container.dataset.state = state;
  $("mj-status").textContent = statusText[state];
  pet?.setMood(state === "thinking" || state === "typing" ? "thinking" : state === "idle" ? "idle" : "happy");
  clearTimeout(idleTimer);
  if (state === "done" || state === "waiting") idleTimer = setTimeout(() => setState("idle"), 15000);
}
function storePreference(key,value) {
  try { localStorage.setItem(key,value); } catch {}
}
function side(value) {
  container.dataset.side = value === "left" ? "left" : "right";
}
function folded(value) {
  container.dataset.folded = value ? "yes" : "no";
  fold.textContent = value ? "💬" : "−";
  fold.setAttribute("aria-label", value ? "แสดงตุ๊กตา" : "ย่อตุ๊กตา");
}
try {
  side(JSON.parse(localStorage.getItem("mj-pos"))?.side);
  folded(localStorage.getItem("mj-fold") === "yes");
} catch { side("right"); folded(false); }

function showChat(open) {
  box.classList.toggle("open",open);
  container.dataset.chat = open ? "open" : "closed";
  launch.setAttribute("aria-expanded", String(open));
  if (open) {
    if (!$("mj-log").children.length) {
      const member = findMember(curChar);
      const hour = new Date().getHours();
      const hello = hour < 11 ? "อรุณสวัสดิ์" : hour < 17 ? "สวัสดี" : "สวัสดีตอนเย็น";
      add(hello+"ค่ะ"+(CFG.username?" คุณ"+CFG.username:"")+" "+member.fx[0]+" "+member.name+" พร้อมช่วยเรื่องสินค้า เติมเงิน หรือแจ้งปัญหา ถามได้เลยนะคะ","b");
    }
    $("mj-in").focus({preventScroll:true});
  } else {
    $("mj-in").blur();
    if (!busy) setState("idle");
    if ($("mj-log").querySelector(".u")) pet.say("ขอบคุณที่แวะมาคุยกันนะคะ 💜");
  }
}
$("mj-close").onclick = () => { showChat(false); launch.focus({preventScroll:true}); };
box.addEventListener("keydown", e => { if (e.key === "Escape") $("mj-close").click(); });
fold.onclick = () => {
  if (box.classList.contains("open")) showChat(false);
  folded(container.dataset.folded !== "yes");
  storePreference("mj-fold",container.dataset.folded);
  if (container.dataset.folded !== "yes") launch.focus({preventScroll:true});
};

// ตัวเลือกเดียวกับ FAQ และหน้าแจ้งปัญหา ไม่ส่งการเล่นหรือการเปลี่ยนตัวไปให้ AI
function setChar(member) {
  if (curChar === member.id) return;
  curChar = member.id;
  $("mj-name").textContent = member.name;
  $("mj-face").src = BASE+"chars/"+curChar+"-small.webp";
  launch.setAttribute("aria-label", "เปิดแชตกับ"+member.name);
  pet?.destroy();
  pet = mountPlush(launch, member, {
    base:BASE,
    open:() => showChat(!box.classList.contains("open")),
    drop:position => { side(position); storePreference("mj-pos",JSON.stringify({side:position})); }
  });
  for (const b of $("mj-who").children) {
    b.classList.toggle("on", b.dataset.c === curChar);
    b.setAttribute("aria-pressed", String(b.dataset.c === curChar));
  }
}
for (const member of crew) {
  const b = document.createElement("button");
  b.className = "who";
  b.dataset.c = member.id;
  b.title = member.en + " · " + member.kind;
  const thumb = new Image();
  thumb.alt = "";
  thumb.loading = "lazy";
  thumb.src = BASE+"chars/"+member.id+"-small.webp";
  b.append(thumb, member.name);
  b.onclick = () => {
    chooseMember(customerKey,member);
    add(member.name+" มาแล้วค่ะ "+member.fx[0]+" "+member.line,"b");
    $("mj-who").classList.remove("show");
    $("mj-who-btn").focus();
  };
  $("mj-who").appendChild(b);
}
window.addEventListener(changeEvent, e => {
  if(e.detail?.key === customerKey) setChar(findMember(e.detail.id));
});
setChar(readMember(customerKey));
setState("idle");

// ยึดเฉพาะมุมล่าง หลบแถบสั่งซื้อ เมนูมือถือ คีย์บอร์ด และกล่องซ้อน
const inShop = Boolean(document.getElementById("vixie-config"));
function positionWidget() {
  const checkout = /^\/(checkout|cart|payment)(\/|$)/.test(location.pathname);
  const blocked = checkout || (inShop && !document.getElementById("vixie-config")) ||
    !!document.querySelector('.vz-backdrop[data-state="open"], [role="dialog"][aria-modal="true"],dialog[open]');
  if (blocked && box.classList.contains("open")) showChat(false);
  host.hidden = blocked;
  const buy = document.querySelector("[data-purchase-actions]");
  container.dataset.buy = buy ? "yes" : "no";
  if (buy && !blocked && container.dataset.chat !== "open") {
    const a = buy.getBoundingClientRect(), d = $("mj-dock").getBoundingClientRect();
    host.hidden = a.left < d.right && a.right > d.left && a.top < d.bottom && a.bottom > d.top;
  }
}
let frame = 0;
function queuePosition() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = 0; positionWidget(); });
}
new MutationObserver(queuePosition).observe(document.body, {childList:true,subtree:true,attributes:true,attributeFilter:["data-state","open","aria-modal"]});
window.addEventListener("resize",queuePosition);
window.addEventListener("scroll",queuePosition,{passive:true});
function fitKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  container.style.setProperty("--view-height",view.height+"px");
  container.style.setProperty("--keyboard", Math.max(0,innerHeight-view.height-view.offsetTop)+"px");
}
window.visualViewport?.addEventListener("resize",fitKeyboard);
fitKeyboard();
positionWidget();

/* ===== แชต ===== */
function add(text, who){
  const d=document.createElement("div"); d.className="m "+who; d.textContent=text;
  $("mj-log").appendChild(d); $("mj-log").scrollTop=1e9;
}
const wait = ms => new Promise(r=>setTimeout(r,ms));

// เก็บบริบทเฉพาะแท็บนี้ ล้างทันทีที่เซสชันเปลี่ยน
const history=[];
let generation=0;
async function getReply(msg){
  try {
    const member = findMember(curChar);
    const r = await fetch(SHOP.api,{method:"POST",headers:{"content-type":"application/json"},
      signal:AbortSignal.timeout(18000),body:JSON.stringify({message:msg,previous:history.slice(-6),persona:member.id,allowAi:$("mj-ai").checked})});
    const j=await r.json();
    if(typeof j.answer==="string")return j;
  } catch {}
  return {answer:"ตอนนี้ยังเช็กข้อมูลสดไม่ได้ค่ะ เลือกดูสินค้า หรือให้ทีมงานช่วยได้นะคะ",links:[{label:"ดูสินค้า",href:"/products"},{label:"ติดต่อร้าน",href:"/support"}]};
}
let busy=false;
async function send(msg){
  msg=msg.trim(); if(!msg||busy) return; busy=true;
  add(msg,"u"); $("mj-in").value=""; const turn=generation;
  setState("thinking");
  const {answer:text,links=[]}=await getReply(msg);
  if(turn!==generation)return;
  history.push(msg.slice(0,1000),text.slice(0,1000));history.splice(0,Math.max(0,history.length-6));
  setState("typing");
  const d=document.createElement("div"); d.className="m b"; $("mj-log").appendChild(d);
  const step=Math.max(3,Math.ceil(text.length/42));for(let i=0;i<text.length;i+=step){ if(turn!==generation)return; d.textContent=text.slice(0,i+step); $("mj-log").scrollTop=1e9; await wait(18); }
  if(turn!==generation)return;
  if(links.length){
    const row=document.createElement("div");row.className="m links";
    for(const item of links){
      if(!/^\/[a-z0-9/-]+$/.test(item.href)||item.href.startsWith("//"))continue;
      const a=linkEl(item.href);a.textContent=item.label;row.appendChild(a);
    }
    $("mj-log").appendChild(row);$("mj-log").scrollTop=1e9;
  }else linkChips(text);
  // จบด้วยคำถาม → น้องรอคุณตอบ, ไม่งั้น = เสร็จแล้ว
  setState(/[?？]\s*\S{0,4}$|ไหมคะ|มั้ยคะ|หรือเปล่าคะ|ไหม\s*$/.test(text.slice(-30))?"waiting":"done");
  busy=false;
}

$("mj-form").onsubmit = e=>{e.preventDefault(); send($("mj-in").value)};
SHOP.quick.forEach(q=>{const b=document.createElement("button");b.textContent=q;b.onclick=()=>send(q);$("mj-quick").appendChild(b)});
// ทางลัดหน้าเว็บ
const SITE=location.origin;
const PAGES={"/products":"🛍️ สินค้าทั้งหมด","/categories":"📂 หมวดหมู่","/topup":"💰 เติมเงิน","/games":"🎮 เติมเกม","/rewards":"⭐ สะสมดาว","/reviews":"💬 รีวิว","/faq":"❓ คำถามที่พบบ่อย","/support":"🛠️ แจ้งเคลม","/contact":"📞 ติดต่อร้าน"};
const tgt=location.origin===SITE?"_self":"_blank";
function linkEl(path){const a=document.createElement("a");a.className="chip-link";a.href=SITE+path;a.target=tgt;a.rel="noopener";a.textContent=PAGES[path];return a}
Object.keys(PAGES).forEach(k=>$("mj-menu").appendChild(linkEl(k)));
// เปิดแผงทีละอัน (เลือกผู้ช่วย / ทางลัด / เอฟเฟกต์ / ติดต่อ)
const PANELS={"mj-who-btn":"mj-who","mj-menu-btn":"mj-menu","mj-fx-btn":"mj-fxp","mj-call-btn":"mj-call"};
Object.entries(PANELS).forEach(([b,p])=>{$(b).onclick=()=>{Object.values(PANELS).forEach(o=>{if(o!==p)$(o).classList.remove("show")});if(p==="mj-fxp")drawFx();$(p).classList.toggle("show")}});
// ค่าจากเว็บ: <script type="application/json" id="vixie-config"> ใน app/(main)/layout.tsx
// { contact:[{label,href,external}], effects:{list:[{key,label}], homeOnly:"/"|null} | null }
function config(){try{return JSON.parse(document.getElementById("vixie-config")?.textContent||"{}")}catch{return {}}}
let CFG=config();
$("mj-consent").hidden=!CFG.account;
function syncSession(){
  const next=config();
  if(next.account!==CFG.account){
    generation++;busy=false;history.length=0;$("mj-log").replaceChildren();$("mj-in").value="";$("mj-ai").checked=false;
    $("mj-consent").hidden=!next.account;setState("idle");showChat(false);
  }
  CFG=next;
}
new MutationObserver(syncSession).observe(document.body,{subtree:true,childList:true,characterData:true});
window.addEventListener("pageshow",syncSession);
// ช่องทางติดต่อ (แทนปุ่มติดต่อลอยเดิม components/layout/floating-contact.tsx)
if(CFG.contact&&CFG.contact.length){$("mj-call-btn").hidden=false;
  const t=document.createElement("div");t.className="ttl";t.textContent="📞 ติดต่อแอดมิน";$("mj-call").appendChild(t);
  CFG.contact.forEach(c=>{const a=document.createElement("a");a.className="chip-link";a.textContent=c.label;
    const h=String(c.href||"");if(!/^(https?:|tel:|mailto:)/.test(h))return;a.href=h;if(c.external){a.target="_blank";a.rel="noopener noreferrer"}$("mj-call").appendChild(a)})}
// เอฟเฟกต์หน้าเว็บ (แทนปุ่มเอฟเฟกต์ลอยเดิม components/effects/festive-effects.tsx)
// เก็บค่าที่ localStorage "vzx-effect" ตัวเดียวกับเว็บ แล้วส่ง event "vzx-effect-change" ให้เว็บวาดใหม่ทันที
const FXKEY="vzx-effect";
function fxChoice(){try{return localStorage.getItem(FXKEY)||"auto"}catch(e){return "auto"}}
function fxSet(k){try{k==="auto"?localStorage.removeItem(FXKEY):localStorage.setItem(FXKEY,k)}catch(e){}
  window.dispatchEvent(new Event("vzx-effect-change"));drawFx()}
function fxAllowed(){const E=CFG.effects;return !!(E&&E.list&&E.list.length)&&!(E.homeOnly&&location.pathname!==E.homeOnly)}
function drawFx(){const P=$("mj-fxp");P.textContent="";const t=document.createElement("div");t.className="ttl";t.textContent="✨ เลือกเอฟเฟกต์หน้าเว็บ";P.appendChild(t);
  const cur=fxChoice();[{key:"auto",label:"↺ คืนค่าตามร้าน"},{key:"off",label:"🚫 ปิดเอฟเฟกต์"}].concat(CFG.effects?CFG.effects.list:[]).forEach(e=>{
    const b=document.createElement("button");b.type="button";b.className="chip-link";b.textContent=e.label;b.setAttribute("aria-pressed",String(cur===e.key));b.onclick=()=>fxSet(e.key);P.appendChild(b)})}
function syncFxBtn(){$("mj-fx-btn").hidden=!fxAllowed();if(!fxAllowed())$("mj-fxp").classList.remove("show")}
syncFxBtn();setInterval(syncFxBtn,1500); // หน้าเปลี่ยนแบบไม่โหลดใหม่ (Next.js) → ตรวจซ้ำว่าหน้านี้ใช้เอฟเฟกต์ได้ไหม
// คำตอบมีลิงก์หน้าเว็บ → ทำเป็นปุ่มพาไป
function linkChips(text){const found=new Set();for(const m of text.matchAll(/varinzxify\.vizmi\.xyz(\/[a-z]+)/g))if(PAGES[m[1]])found.add(m[1]);
  if(!found.size)return;const d=document.createElement("div");d.className="m links";found.forEach(k=>d.appendChild(linkEl(k)));$("mj-log").appendChild(d);$("mj-log").scrollTop=1e9}
})();
