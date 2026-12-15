/*! VARINZXIFY Vixie Crew assistant widget — อ่านอย่างเดียว ไม่มีสิทธิ์แก้ไขเว็บ */
(function(){
if(window.__vixieAssistant)return; window.__vixieAssistant=1;
var cs=document.currentScript; var BASE=(cs&&cs.dataset.base)||(cs?cs.src.replace(/[^/]*$/,""):"/assistant/");
function start(){
var host=document.createElement("div"); host.id="vixie-assistant"; document.body.appendChild(host);
var R=host.attachShadow({mode:"open"});
R.innerHTML="<style>"+"\n  :host{all:initial;font-family:Prompt,system-ui,sans-serif;color:#26284a;--ink:#26284a;--bg:#f4f5fb;--card:#fff;--accent:#7c6cf0;--soft:#ece9ff;--warn:#ff9f43;--ok:#2ec4a0}\n  *{box-sizing:border-box}\n  /* --- หน้าเว็บตัวอย่าง --- */\n\n  /* --- วิดเจ็ต --- */\n  #mj-launcher{position:fixed;right:20px;bottom:20px;width:96px;height:110px;cursor:pointer;border:0;background:none;padding:0;z-index:9999}\n  #mj-badge{position:absolute;top:-6px;left:50%;transform:translateX(-50%);white-space:nowrap;background:var(--ink);color:#fff;font-size:12px;padding:3px 10px;border-radius:99px}\n  #mj-box{position:fixed;right:20px;bottom:140px;width:360px;max-width:calc(100vw - 40px);height:min(480px,calc(100vh - 250px));background:#fff;border:2px solid var(--ink);border-radius:20px;display:none;flex-direction:column;overflow:hidden;z-index:9999;box-shadow:6px 6px 0 #d8d3ff}\n  #mj-box.open{display:flex}\n  .mj-head{background:var(--soft);padding:12px 16px;display:flex;align-items:center;gap:10px;border-bottom:2px solid var(--ink)}\n  .mj-head b{flex:1}\n  .mj-head .mj-tools button{font-size:17px;padding:2px 4px}\n  .mj-panel{display:none;flex-wrap:wrap;gap:6px;padding:10px 12px;border-bottom:2px solid var(--soft);background:#fcfbff}\n  .mj-panel.show{display:flex}\n  .mj-panel .who{width:58px;border:2px solid #eee;border-radius:12px;background:#fff;cursor:pointer;padding:2px;font:inherit;font-size:10px;line-height:1.2}\n  .mj-panel .who.on{border-color:var(--accent);background:var(--soft)}\n  .mj-panel .who img{width:100%;height:50px;object-fit:contain;display:block}\n  .chip-link{display:inline-block;font-size:12px;border:1.5px solid var(--ink);border-radius:99px;padding:3px 10px;color:var(--ink);text-decoration:none;background:#fff}\n  .chip-link:hover{background:var(--soft)}\n  .mj-panel .ttl{width:100%;font-size:12px;font-weight:600;margin-bottom:2px}\n  .chip-link[aria-pressed=true]{background:var(--ink);color:#fff}\n  button.chip-link{font:inherit;font-size:12px;cursor:pointer}\n  .mj-tools [hidden]{display:none}\n  .m.links{background:none;padding:0;display:flex;flex-wrap:wrap;gap:6px}\n  .mj-head button{border:0;background:none;font-size:20px;cursor:pointer;color:var(--ink)}\n  .mj-status{font-size:12px;opacity:.7}\n  #mj-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}\n  .m{max-width:80%;padding:9px 13px;border-radius:14px;line-height:1.5;font-size:14px;white-space:pre-line}\n  .m.u{align-self:flex-end;background:#cfe0ff}\n  .m.b{align-self:flex-start;background:var(--soft)}\n  .m.sys{align-self:center;background:#fff4e6;font-size:12px}\n  .quick{display:flex;gap:6px;flex-wrap:wrap;padding:0 14px 8px}\n  .quick button{font:inherit;font-size:12px;border:1.5px solid var(--accent);color:var(--accent);background:#fff;border-radius:99px;padding:4px 10px;cursor:pointer}\n  form{display:flex;gap:8px;padding:10px;border-top:2px solid var(--soft)}\n  form input{flex:1;font:inherit;border:2px solid #ddd;border-radius:12px;padding:8px 12px}\n  form button{font:inherit;border:0;background:var(--accent);color:#fff;border-radius:12px;padding:0 16px;cursor:pointer}\n\n  /* --- ตัวน้อง (รูป) + แอนิเมชันตามสถานะ --- */\n  #mj-launcher{width:150px;height:200px}\n  /* ชั้นซ้อน: lean(เอนตามเมาส์) > move(ท่าตามสถานะ) > act(ท่าสุ่ม) > img(หายใจ) — แต่ละชั้นจังหวะต่างกัน เลยไม่ดูวนลูป */\n  .pet{position:relative;display:block;width:150px;height:172px;margin-top:24px}\n  .pet .shadow{position:absolute;left:22%;right:22%;bottom:0;height:8px;border-radius:50%;background:rgba(0,0,0,.16);filter:blur(2px)}\n  .pet .lean,.pet .move,.pet .act{position:absolute;inset:0;transform-origin:50% 96%}\n  .pet .lean{transition:transform .9s cubic-bezier(.3,1.4,.5,1)}\n  .pet img{width:100%;height:100%;object-fit:contain;transform-origin:50% 96%;filter:drop-shadow(0 3px 3px rgba(0,0,0,.12))}\n  #mj-fx{position:absolute;top:-6px;right:-10px;font-size:15px;background:#fff;border:2px solid var(--ink);border-radius:12px;padding:0 6px;line-height:1.5;transition:opacity .3s}\n  [data-state=idle] .move{animation:sway 6.3s ease-in-out infinite}\n  [data-state=idle] .rig{animation-duration:4.6s}\n  [data-state=thinking] .move{animation:ponder 3.1s ease-in-out infinite}\n  [data-state=typing] .move{animation:busy 1.3s ease-in-out infinite}\n  [data-state=typing] .rig{animation-duration:1.9s}\n  [data-state=waiting] .move{animation:call 2.4s ease-in-out infinite}\n  [data-state=done] .move{animation:cheer 1.2s cubic-bezier(.3,.7,.4,1) 2,sway 6.3s ease-in-out 2.4s infinite}\n  [data-state=done] .shadow,[data-state=waiting] .shadow{animation:shadow 1.2s ease-in-out 2}\n  #mj-fx{animation:float 2.6s ease-in-out infinite}\n  [data-state=typing] #mj-fx{animation:blink 1.1s ease-in-out infinite}\n  /* ท่าสุ่มตอนว่าง */\n  .act.peek{animation:peek 2.2s ease-in-out}\n  .act.hop{animation:hop .9s cubic-bezier(.3,.7,.4,1)}\n  .act.stretch{animation:stretch 1.6s ease-in-out}\n  .act.wiggle{animation:wig 1s ease-in-out}\n  /* ตา + ลูกเล่น */\n  .rig{position:absolute;bottom:0;left:50%;height:100%;transform-origin:50% 96%;animation:breathe 3.7s ease-in-out infinite}\n  .rig img,.rig svg{position:absolute;inset:0;width:100%;height:100%}\n  .rig svg{overflow:visible;pointer-events:none}\n  .e-happy,.e-sleep,.e-sq,.e-dizzy{display:none}\n  .pet[data-eyes=happy] .e-open,.pet[data-eyes=sleep] .e-open,.pet[data-eyes=sq] .e-open,.pet[data-eyes=dizzy] .e-open{display:none}\n  .pet[data-eyes=happy] .e-happy,.pet[data-eyes=sleep] .e-sleep,.pet[data-eyes=sq] .e-sq,.pet[data-eyes=dizzy] .e-dizzy{display:inline}\n  .look{transition:transform .35s cubic-bezier(.3,1.3,.5,1)}\n  .sz,.lid,.e-dizzy{transform-box:fill-box;transform-origin:center}\n  .sz{transition:transform .25s cubic-bezier(.3,1.6,.5,1)}\n  .pet[data-eyes=big] .sz{transform:scale(1.2)}\n  .lid{transition:transform .07s}\n  .lid.shut{transform:scaleY(.1)}\n  .e-dizzy{animation:spin .9s linear infinite}\n  .blush{opacity:0;transition:opacity .4s}\n  .pet.blushing .blush{opacity:.65}\n  .act.dizzy{animation:dizzy 1.6s ease-in-out}\n  .act.squish{transform:scale(1.12,.84);transition:transform .3s}\n  .act.pop{animation:popback .55s cubic-bezier(.3,1.6,.5,1)}\n  .fxp{position:fixed;pointer-events:none;font-size:20px;z-index:10000;animation:pop 1.1s ease-out forwards}\n  #mj-say{position:fixed;right:150px;bottom:150px;max-width:180px;background:#fff;border:2px solid var(--ink);border-radius:14px 14px 4px 14px;padding:6px 12px;font-size:13px;opacity:0;transform:translateY(6px) scale(.9);transition:.25s;pointer-events:none;z-index:9999}\n  #mj-say.show{opacity:1;transform:none}\n  @keyframes spin{to{transform:rotate(360deg)}}\n  @keyframes dizzy{0%,100%{transform:none}15%{transform:rotate(-10deg)}35%{transform:rotate(9deg)}55%{transform:rotate(-7deg)}75%{transform:rotate(4deg)}}\n  @keyframes popback{0%{transform:scale(1.12,.84)}45%{transform:scale(.9,1.12) translateY(-16px)}100%{transform:none}}\n  @keyframes pop{0%{transform:translate(0,0) scale(.3);opacity:0}20%{opacity:1;transform:translate(calc(var(--dx)*.3),-16px) scale(1.15)}100%{transform:translate(var(--dx),-80px) scale(.8);opacity:0}}\n  /* แขน-ขา: ตัดรูปเป็นชิ้น (ตัว / เท้าซ้าย / เท้าขวา / มือ+ของในมือ) แล้วขยับแยกกัน */\n  .part{position:absolute;inset:0}\n  .p-body{clip-path:inset(0 0 calc(100% - var(--fy,88%)) 0)}\n  .p-fl{clip-path:polygon(0 var(--fy,88%),var(--fx,50%) var(--fy,88%),var(--fx,50%) 100%,0 100%);transform-origin:38% var(--fy,88%)}\n  .p-fr{clip-path:polygon(var(--fx,50%) var(--fy,88%),100% var(--fy,88%),100% 100%,var(--fx,50%) 100%);transform-origin:62% var(--fy,88%)}\n  .p-hand{-webkit-mask:radial-gradient(ellipse var(--hrx,20%) var(--hry,12%) at var(--hx,50%) var(--hy,60%),#000 60%,transparent 100%);mask:radial-gradient(ellipse var(--hrx,20%) var(--hry,12%) at var(--hx,50%) var(--hy,60%),#000 60%,transparent 100%);transform-origin:var(--hx,50%) calc(var(--hy,60%) - 8%)}\n  /* ขา */\n  [data-state=thinking] .p-fr{animation:tapR 1.3s ease-in-out infinite}\n  [data-state=typing] .p-fl{animation:tapL .55s ease-in-out infinite}\n  [data-state=typing] .p-fr{animation:tapR .55s ease-in-out .27s infinite}\n  [data-state=waiting] .p-fl{animation:tapL .4s ease-in-out infinite}\n  [data-state=waiting] .p-fr{animation:tapR .4s ease-in-out .2s infinite}\n  [data-state=done] .p-fl{animation:danceL .7s ease-in-out 3}\n  [data-state=done] .p-fr{animation:danceR .7s ease-in-out .35s 3}\n  .pet.march .p-fl{animation:tapL .5s ease-in-out 3}\n  .pet.march .p-fr{animation:tapR .5s ease-in-out .25s 3}\n  /* มือ */\n  [data-state=thinking] .p-hand{animation:sip 3.2s ease-in-out infinite}\n  [data-state=typing] .p-hand{animation:typeH .32s ease-in-out infinite}\n  [data-state=waiting] .p-hand{animation:waveH .55s ease-in-out infinite}\n  [data-state=done] .p-hand{animation:cheerH .7s ease-in-out 3}\n  .pet.handsup .p-hand{animation:cheerH .6s ease-in-out}\n  @keyframes tapL{0%,100%{transform:none}40%{transform:translateY(-2.2%) rotate(-6deg)}}\n  @keyframes tapR{0%,100%{transform:none}40%{transform:translateY(-2.2%) rotate(6deg)}}\n  @keyframes danceL{0%,100%{transform:none}50%{transform:translate(-1%,-3.5%) rotate(-10deg)}}\n  @keyframes danceR{0%,100%{transform:none}50%{transform:translate(1%,-3.5%) rotate(10deg)}}\n  @keyframes sip{0%,25%,85%,100%{transform:none}45%,65%{transform:translateY(-3%) rotate(-2deg)}}\n  @keyframes typeH{0%,100%{transform:none}50%{transform:translateY(-.8%)}}\n  @keyframes waveH{0%,100%{transform:rotate(-3deg) translateY(-1%)}50%{transform:rotate(3deg) translateY(-2%)}}\n  @keyframes cheerH{0%,100%{transform:none}45%{transform:translateY(-4.5%) scale(1.04)}}\n  @media (prefers-reduced-motion:reduce){.pet *{animation:none!important;transition:none!important}}\n  #mj-box{bottom:230px}\n  @keyframes breathe{0%,100%{transform:scale(1,1)}45%{transform:scale(1.018,.982)}55%{transform:scale(1.02,.98)}}\n  @keyframes sway{0%,100%{transform:rotate(0)}25%{transform:rotate(-1.6deg) translateX(-1px)}50%{transform:rotate(.4deg)}75%{transform:rotate(1.8deg) translateX(1px)}}\n  @keyframes ponder{0%,100%{transform:rotate(0)}20%,45%{transform:rotate(-6deg) translateX(-2px)}60%{transform:rotate(-2deg)}75%,90%{transform:rotate(4deg) translateX(1px)}}\n  @keyframes busy{0%,100%{transform:translateY(0) scale(1,1)}30%{transform:translateY(-3px) scale(.99,1.01)}50%{transform:translateY(0) scale(1.02,.98)}70%{transform:translateY(-1.5px) rotate(1deg)}}\n  @keyframes call{0%,55%,100%{transform:translateY(0) rotate(0)}8%{transform:translateY(-10px) scale(.97,1.04)}14%{transform:translateY(0) scale(1.05,.94)}20%{transform:rotate(-8deg)}28%{transform:rotate(8deg)}36%{transform:rotate(-6deg)}44%{transform:rotate(3deg)}}\n  @keyframes cheer{0%{transform:scale(1,1)}15%{transform:scale(1.08,.9)}40%{transform:translateY(-22px) scale(.94,1.07) rotate(-4deg)}65%{transform:translateY(0) scale(1.08,.92)}80%{transform:scale(.98,1.02)}100%{transform:scale(1,1)}}\n  @keyframes shadow{40%{transform:scale(.7);opacity:.5}}\n  @keyframes peek{0%,100%{transform:none}25%,45%{transform:rotate(-7deg) translateX(-4px)}60%,80%{transform:rotate(6deg) translateX(3px)}}\n  @keyframes hop{0%,100%{transform:none}20%{transform:scale(1.06,.92)}50%{transform:translateY(-12px) scale(.96,1.05)}80%{transform:scale(1.04,.95)}}\n  @keyframes stretch{0%,100%{transform:none}35%,60%{transform:scale(.95,1.07)}75%{transform:scale(1.04,.96)}}\n  @keyframes wig{0%,100%{transform:none}20%{transform:rotate(-5deg)}40%{transform:rotate(5deg)}60%{transform:rotate(-3deg)}80%{transform:rotate(2deg)}}\n  @keyframes float{50%{transform:translateY(-4px)}}\n  @keyframes blink{50%{opacity:.35}}\n  /* ตำแหน่งบนเว็บจริง: ยกขึ้นเหนือปุ่มติดต่อลอย (FloatingDock) และแถบเมนูมือถือ */\n  #mj{--mj-bottom:16px}\n  @media (max-width:1023px){#mj{--mj-bottom:80px}#mj-launcher{transform:scale(.78);transform-origin:100% 100%}}\n  /* ขยับไปทางซ้ายของแถวปุ่มลอยฝั่งขวา (กว้าง 48–56px + ระยะขอบ 16px) ไม่บังปุ่มติดต่อ/เพลง */\n  #mj-launcher{right:80px;bottom:var(--mj-bottom)}\n  #mj-box{right:12px;bottom:calc(var(--mj-bottom) + 170px);height:min(480px,calc(100dvh - var(--mj-bottom) - 190px));max-width:calc(100vw - 24px)}\n  #mj-say{right:208px;bottom:calc(var(--mj-bottom) + 110px)}\n\n#mj,#mj button,#mj input{font-family:inherit}"+"</style>"+"\n<div id=\"mj\" data-state=\"idle\">\n  <div id=\"mj-box\" role=\"dialog\" aria-label=\"แชตกับน้องผู้ช่วย\">\n    <div class=\"mj-head\">\n      <div><b id=\"mj-name\">น้องผู้ช่วย</b><div class=\"mj-status\" id=\"mj-status\">พักผ่อนอยู่</div></div>\n      <span style=\"flex:1\"></span>\n      <span class=\"mj-tools\"><button id=\"mj-who-btn\" title=\"เลือกผู้ช่วย\" aria-label=\"เลือกผู้ช่วย\">🎭</button><button id=\"mj-fx-btn\" title=\"เอฟเฟกต์หน้าเว็บ\" aria-label=\"เอฟเฟกต์หน้าเว็บ\" hidden>✨</button><button id=\"mj-call-btn\" title=\"ช่องทางติดต่อ\" aria-label=\"ช่องทางติดต่อ\" hidden>📞</button><button id=\"mj-menu-btn\" title=\"ทางลัด\" aria-label=\"ทางลัด\">☰</button></span>\n      <button id=\"mj-close\" aria-label=\"ปิด\">×</button>\n    </div>\n    <div class=\"mj-panel\" id=\"mj-who\"></div>\n    <div class=\"mj-panel\" id=\"mj-menu\"></div>\n    <div class=\"mj-panel\" id=\"mj-fxp\"></div>\n    <div class=\"mj-panel\" id=\"mj-call\"></div>\n    <div id=\"mj-log\"></div>\n    <div class=\"quick\" id=\"mj-quick\"></div>\n    <form id=\"mj-form\">\n      <input id=\"mj-in\" placeholder=\"พิมพ์ข้อความถึงน้องผู้ช่วย…\" autocomplete=\"off\">\n      <button>ส่ง</button>\n    </form>\n  </div>\n\n  <div id=\"mj-say\"></div>\n  <button id=\"mj-launcher\" aria-label=\"เปิดแชต\">\n    <span id=\"mj-badge\">พักผ่อน</span>\n    <span class=\"pet\" id=\"mj-pet\" data-eyes=\"open\"><span class=\"shadow\"></span><span class=\"lean\" id=\"mj-lean\"><span class=\"move\"><span class=\"act\" id=\"mj-act\"><span class=\"rig\" id=\"mj-rig\"><span class=\"part p-body\"><img id=\"mj-img\" src=\"\" alt=\"น้องผู้ช่วย\"></span><span class=\"part p-fl\"><img src=\"\" alt=\"\"></span><span class=\"part p-fr\"><img src=\"\" alt=\"\"></span><span class=\"part p-hand\"><img src=\"\" alt=\"\"></span><svg id=\"mj-svg\" xmlns=\"http://www.w3.org/2000/svg\"></svg></span></span></span></span><span id=\"mj-fx\">💤</span></span>\n  </button>\n</div>\n\n";

/* ===== ตั้งค่าร้าน (แก้ตรงนี้) ===== */
const SHOP = {
  api: "https://exqqfuszwkqkahktofkd.supabase.co/functions/v1/assistant-chat",
  greeting: "สวัสดีค่า น้องเป็นผู้ช่วยของ VARINZXIFY ถามเรื่องสินค้า เติมเงิน เติมเกม หรือแจ้งปัญหาได้เลยนะคะ 💜",
  quick:["มีสินค้าอะไรบ้าง","สะสมดาวยังไง","แจ้งเคลมยังไง","เติมเกมได้ไหม"]
};

/* ===== สถานะของน้อง ===== */
const STATES = {
  idle:    {label:"พักผ่อน",   text:"พักผ่อนอยู่", fx:"💤"},
  thinking:{label:"กำลังคิด",  text:"กำลังอ่านข้อความ…", fx:"💭"},
  typing:  {label:"กำลังตอบ",  text:"กำลังพิมพ์…", fx:"•••"},
  waiting: {label:"รอคุณ",     text:"รอคุณตอบอยู่นะ", fx:"💬"},
  done:    {label:"เสร็จแล้ว", text:"ตอบเรียบร้อย", fx:"✨"},
};
const $ = id => R.getElementById(id);
let idleTimer;
function setState(s){
  $("mj").dataset.state = s;
  $("mj-badge").textContent = STATES[s].label;
  $("mj-status").textContent = STATES[s].text;
  $("mj-fx").textContent = STATES[s].fx;
  R.querySelectorAll("#stateChips .chip").forEach(c=>c.classList.toggle("on",c.dataset.s===s));
  clearTimeout(idleTimer);
  if(s==="done") idleTimer = setTimeout(()=>setState("idle"), 15000);
}

/* ===== แชต ===== */
function add(text, who){
  const d=document.createElement("div"); d.className="m "+who; d.textContent=text;
  $("mj-log").appendChild(d); $("mj-log").scrollTop=1e9;
}
const wait = ms => new Promise(r=>setTimeout(r,ms));

// ถาม AI ผ่าน Supabase Edge Function (อ่านอย่างเดียว ไม่มีสิทธิ์แก้เว็บ)
const history=[];
async function getReply(){
  try{
    const r=await fetch(SHOP.api,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:history,persona:curChar})});
    const j=await r.json(); return j.reply||"ขอโทษค่ะ ระบบขัดข้องชั่วคราว ลองใหม่อีกครั้งนะคะ 🙏";
  }catch(e){ return "ขอโทษค่ะ เชื่อมต่อไม่ได้ ลองใหม่อีกครั้งนะคะ 🙏"; }
}
let busy=false;
async function send(msg){
  msg=msg.trim(); if(!msg||busy) return; busy=true;
  add(msg,"u"); $("mj-in").value=""; history.push({role:"user",content:msg});
  setState("thinking");
  const text=await getReply();
  history.push({role:"assistant",content:text});
  setState("typing");
  const d=document.createElement("div"); d.className="m b"; $("mj-log").appendChild(d);
  for(let i=0;i<text.length;i+=2){ d.textContent=text.slice(0,i+2); $("mj-log").scrollTop=1e9; await wait(18); }
  linkChips(text);
  // จบด้วยคำถาม → น้องรอคุณตอบ, ไม่งั้น = เสร็จแล้ว
  setState(/[?？]\s*\S{0,4}$|ไหมคะ|มั้ยคะ|หรือเปล่าคะ|ไหม\s*$/.test(text.slice(-30))?"waiting":"done");
  busy=false;
}

$("mj-form").onsubmit = e=>{e.preventDefault(); send($("mj-in").value)};
$("mj-launcher").onclick = ()=>{
  const box=$("mj-box"); box.classList.toggle("open");
  if(box.classList.contains("open") && !$("mj-log").children.length){ add(greet(),"b"); }
  if(box.classList.contains("open")) $("mj-in").focus();
};
$("mj-close").onclick = ()=>$("mj-box").classList.remove("open");
SHOP.quick.forEach(q=>{const b=document.createElement("button");b.textContent=q;b.onclick=()=>send(q);$("mj-quick").appendChild(b)});
/* ===== ตัวละคร ===== */
const CHARS = {cat:"แมวม่วง",bunny:"กระต่ายหูฟัง",strawberry:"กระต่ายสตรอว์เบอร์รี",duck:"เป็ด",dino:"ไดโน",frog:"กบ",panda:"แพนด้า",bear:"หมี"};
// ทีม "Vixie Crew" — ชื่ออังกฤษ / ชื่อไทย / ชื่อลูกครึ่ง / บุคลิก / คำลงท้าย
const PERSONA = {
  cat:       {en:"Nova",  th:"ดาวเหนือ", mix:"โนวา ภัทรดาว",   vibe:"ช่างภาพสายวิ้ง ร่าเริง",      end:"ค่ะ"},
  bunny:     {en:"Echo",  th:"พิณ",      mix:"เอคโค่ พิณทิพย์", vibe:"ดีเจสายชิล",                 end:"ค่ะ"},
  strawberry:{en:"Ruby",  th:"สตรอว์",   mix:"รูบี้ ชมพูนุท",  vibe:"สาวหวาน ใจดีที่สุดในแก๊ง",   end:"ค่ะ"},
  duck:      {en:"Sol",   th:"ตะวัน",    mix:"โซล ตะวันฉาย",   vibe:"สายแดด มั่นใจ คูล ๆ",       end:"ค่ะ"},
  dino:      {en:"Rex",   th:"ภูผา",     mix:"เร็กซ์ ภูผา",     vibe:"เกมเมอร์ตัวจี๊ด",            end:"ค่ะ"},
  frog:      {en:"Jade",  th:"ใบบัว",    mix:"เจด ใบบัว",      vibe:"เนิร์ดใจดี",                 end:"ครับ"},
  panda:     {en:"Ash",   th:"หมอก",     mix:"แอช ภูวินท์",    vibe:"เกมเมอร์สายนิ่ง",            end:"ครับ"},
  bear:      {en:"Mocha", th:"โกโก้",    mix:"โมคา ณิชา",     vibe:"เลขาสายเป๊ะ",               end:"ค่ะ"}
};
let curChar="cat";
// ทักทายตามเวลา
function greet(){const P=PERSONA[curChar],h=new Date().getHours();
  const hi=h<11?"อรุณสวัสดิ์":h<17?"สวัสดี":h<21?"สวัสดีตอนเย็น":"ดึกแล้วยังไม่นอนอีกน้า~ สวัสดี";
  return hi+P.end+" "+P.en+" ("+P.th+") จาก VARINZXIFY มาช่วยแล้ว ถามเรื่องสินค้า เติมเงิน เติมเกม สะสมดาว หรือแจ้งปัญหาได้เลยน้า 💜";}
function setChar(c){
  curChar=c; const P=PERSONA[c]; $("mj-name").textContent=P.en+" · น้อง"+P.th; $("mj-img").alt=P.mix;
  R.querySelectorAll("#mj-who .who").forEach(b=>b.classList.toggle("on",b.dataset.c===c));
  R.querySelectorAll("#mj-rig img").forEach(i=>i.src=BASE+"chars/"+c+".webp");
  setTimeout(()=>buildRig(c));
  try{localStorage.setItem("mj-char", c)}catch(e){}
  R.querySelectorAll("#charPick button").forEach(b=>b.classList.toggle("on",b.dataset.c===c));
}
// แผงเลือกผู้ช่วยในแชต
Object.entries(PERSONA).forEach(([k,P])=>{const b=document.createElement("button");b.className="who";b.dataset.c=k;b.title=P.mix+" — "+P.vibe;
  b.innerHTML='<img src="'+BASE+'chars/'+k+'.webp" alt="">'+P.en;b.onclick=()=>{setChar(k);add("เปลี่ยนเป็น "+P.en+" แล้ว~ "+P.mix+" ("+P.vibe+") ยินดีที่ได้ช่วย"+P.end+" ✨","b");$("mj-who").classList.remove("show")};$("mj-who").appendChild(b)});
// ทางลัดหน้าเว็บ
const SITE="https://varinzxify.vizmi.xyz";
const PAGES={"/products":"🛍️ สินค้าทั้งหมด","/categories":"📂 หมวดหมู่","/topup":"💰 เติมเงิน","/games":"🎮 เติมเกม","/rewards":"⭐ สะสมดาว","/reviews":"💬 รีวิว","/faq":"❓ คำถามที่พบบ่อย","/support":"🛠️ แจ้งเคลม","/contact":"📞 ติดต่อร้าน"};
const tgt=location.origin===SITE?"_self":"_blank";
function linkEl(path){const a=document.createElement("a");a.className="chip-link";a.href=SITE+path;a.target=tgt;a.rel="noopener";a.textContent=PAGES[path];return a}
Object.keys(PAGES).forEach(k=>$("mj-menu").appendChild(linkEl(k)));
// เปิดแผงทีละอัน (เลือกผู้ช่วย / ทางลัด / เอฟเฟกต์ / ติดต่อ)
const PANELS={"mj-who-btn":"mj-who","mj-menu-btn":"mj-menu","mj-fx-btn":"mj-fxp","mj-call-btn":"mj-call"};
Object.entries(PANELS).forEach(([b,p])=>{$(b).onclick=()=>{Object.values(PANELS).forEach(o=>{if(o!==p)$(o).classList.remove("show")});if(p==="mj-fxp")drawFx();$(p).classList.toggle("show")}});
// ค่าจากเว็บ: <script type="application/json" id="vixie-config"> ใน app/(main)/layout.tsx
// { contact:[{label,href,external}], effects:{list:[{key,label}], homeOnly:"/"|null} | null }
let CFG={};try{CFG=JSON.parse(window.document.getElementById("vixie-config")?.textContent||"{}")}catch(e){}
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
let saved; try{saved=localStorage.getItem("mj-char")}catch(e){}
setChar(PERSONA[saved]?saved:"cat");
// ทักเบา ๆ ถ้าลูกค้าเดินดูเว็บนาน ๆ โดยยังไม่เปิดแชต (ครั้งเดียว)
setTimeout(()=>{if(!$("mj-box").classList.contains("open")&&typeof say==="function"){say("หาอะไรอยู่หรือเปล่า"+PERSONA[curChar].end+"? ถาม "+PERSONA[curChar].en+" ได้น้า~");setEyes("big",1500);petMove("handsup",1200)}},25000);
/* ===== ขยับแบบธรรมชาติ ===== */
// 1) ท่าเล็ก ๆ แบบสุ่มเวลาว่าง (ไม่ซ้ำจังหวะ)
function petMove(cls,ms){const p=$("mj-pet");p.classList.add(cls);setTimeout(()=>p.classList.remove(cls),ms)}
const ACTS={idle:["peek","stretch","hop","wiggle","march","handsup"],thinking:["peek","wiggle"],done:["hop","wiggle"],waiting:[],typing:[]};
(function randomAct(){
  const list=ACTS[$("mj").dataset.state]||[], el=$("mj-act");
  if(list.length && !el.className.includes(" ")){
    const a=list[Math.floor(Math.random()*list.length)];
    if(a==="march"||a==="handsup"){petMove(a,1600);setTimeout(randomAct,4000+Math.random()*7000);return}
    el.classList.add(a); el.addEventListener("animationend",()=>el.classList.remove(a),{once:true});
  }
  setTimeout(randomAct, 4000+Math.random()*7000);
})();
// 2) เอนตัวไปทางเมาส์นิด ๆ เหมือนหันมาสนใจ
let leanRaf;
addEventListener("pointermove",e=>{
  cancelAnimationFrame(leanRaf);
  leanRaf=requestAnimationFrame(()=>{
    const r=$("mj-lean").getBoundingClientRect(), dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2);
    const d=Math.hypot(dx,dy), k=Math.max(0,1-d/700);
    $("mj-lean").style.transform="rotate("+(Math.max(-1,Math.min(1,dx/300))*6*k)+"deg) translateY("+(-3*k)+"px)";
  });
});
/* ===== ตาขยับได้ ===== */
// ตำแหน่งตาในรูปต้นฉบับ (px): [x, y, รัศมี, (ตาที่ขยิบ: กว้าง, สูง ของแพตช์)]
const RIG={
  cat:[[450,631,36],[703,623,36]], bear:[[463,521,35],[687,519,35]], duck:[[586,565,34],[792,545,32]],
  panda:[[429,525,34],[676,526,33]], strawberry:[[446,596,36],[699,597,36]],
  bunny:[[528,553,34],[721,526,34,48,34]], dino:[[454,554,31],[696,550,31,48,36]], frog:[[483,563,36],[746,543,36,52,32]]
};
// เท้า: fy = เส้นตัดข้อเท้า, fx = เส้นแบ่งซ้าย/ขวา | มือ: จุดกลางและขนาดวงรี (ครอบมือ+ของที่ถือ)
const LIMB={
  cat:{fy:.875,fx:.5,hx:.55,hy:.635,hrx:.26,hry:.12}, bunny:{fy:.89,fx:.5,hx:.6,hy:.62,hrx:.2,hry:.14},
  strawberry:{fy:.86,fx:.5,hx:.49,hy:.62,hrx:.22,hry:.15}, duck:{fy:.87,fx:.5,hx:.6,hy:.61,hrx:.21,hry:.14},
  dino:{fy:.855,fx:.48,hx:.49,hy:.555,hrx:.23,hry:.11}, frog:{fy:.835,fx:.5,hx:.53,hy:.59,hrx:.24,hry:.13},
  panda:{fy:.856,fx:.5,hx:.51,hy:.57,hrx:.24,hry:.11}, bear:{fy:.85,fx:.5,hx:.56,hy:.6,hrx:.25,hry:.11}
};
const ORIGW={cat:1086,bunny:1168,strawberry:1140,duck:1168,dino:1149,frog:1111,panda:1122,bear:1124};
const pixCache={};
async function pixels(c){
  if(pixCache[c]) return pixCache[c];
  const im=new Image(); if(new URL(BASE,location.href).origin!==location.origin) im.crossOrigin="anonymous"; im.src=BASE+"chars/"+c+".webp"; await im.decode();
  const cv=document.createElement("canvas"); cv.width=im.naturalWidth; cv.height=im.naturalHeight;
  const x=cv.getContext("2d",{willReadFrequently:true}); x.drawImage(im,0,0);
  return pixCache[c]={W:cv.width,H:cv.height,d:x.getImageData(0,0,cv.width,cv.height).data};
}
function avgColor(P,pts){let r=0,g=0,b=0,n=0;for(const [x,y] of pts){const i=(Math.round(y)*P.W+Math.round(x))*4;if(P.d[i+3]<200)continue;r+=P.d[i];g+=P.d[i+1];b+=P.d[i+2];n++}return n?"rgb("+(r/n|0)+","+(g/n|0)+","+(b/n|0)+")":"#f7dccf"}
function ring(cx,cy,rx,ry){const p=[];for(let a=-0.4;a<=Math.PI+0.4;a+=0.1)for(let k=1.3;k<=1.6;k+=0.06)p.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]);return p}
function disc(cx,cy,r){const p=[];for(let y=-r;y<=r;y+=2)for(let x=-r;x<=r;x+=2)if(x*x+y*y<=r*r)p.push([cx+x,cy+y]);return p}
let EYES=[];
async function buildRig(c){
  const P=await pixels(c), E=RIG[c].map(e=>e.map(v=>v*P.W/ORIGW[c])), svg=$("mj-svg"), rig=$("mj-rig");
  const h=rig.parentElement.clientHeight||172, w=h*P.W/P.H;
  rig.style.width=w+"px"; rig.style.marginLeft=(-w/2)+"px";
  svg.setAttribute("viewBox","0 0 "+P.W+" "+P.H);
  const Lm=LIMB[c]; for(const k in Lm) rig.style.setProperty("--"+k,(Lm[k]*100)+"%");
  const ink=avgColor(P,disc(E[0][0],E[0][1],E[0][2]*.45));
  let defs='<defs><filter id="mjbl" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="'+(E[0][2]*.4)+'"/></filter>', body="";
  E.forEach(([cx,cy,r,wrx,wry],i)=>{
    const s=i?1:-1, rx=wrx||r, ry=wry||r, skin=avgColor(P,ring(cx,cy,rx,ry)), st='stroke="'+ink+'" stroke-width="'+(r*.34)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"';
    defs+='<radialGradient id="mjsk'+i+'"><stop offset=".68" stop-color="'+skin+'"/><stop offset="1" stop-color="'+skin+'" stop-opacity="0"/></radialGradient>';
    let sp="M"+cx+" "+cy; for(let a=0;a<=4*Math.PI;a+=.3){const rr=r*a/(4*Math.PI);sp+=" L"+(cx+Math.cos(a)*rr).toFixed(1)+" "+(cy+Math.sin(a)*rr).toFixed(1)}
    body+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx*1.7+'" ry="'+ry*1.7+'" fill="url(#mjsk'+i+')"/>'
      +'<ellipse class="blush" cx="'+(cx+s*1.25*r)+'" cy="'+(cy+1.7*r)+'" rx="'+1.1*r+'" ry="'+.6*r+'" fill="#ff7f9a" filter="url(#mjbl)"/>'
      +'<g class="look e-open" data-r="'+r+'"><g class="sz"><g class="lid"><ellipse cx="'+cx+'" cy="'+cy+'" rx="'+r+'" ry="'+r*1.05+'" fill="'+ink+'"/>'
      +'<circle cx="'+(cx-.32*r)+'" cy="'+(cy-.36*r)+'" r="'+.27*r+'" fill="#fff" opacity=".9"/><circle cx="'+(cx+.3*r)+'" cy="'+(cy+.32*r)+'" r="'+.11*r+'" fill="#fff" opacity=".6"/></g></g></g>'
      +'<path class="e-happy" '+st+' d="M'+(cx-r)+' '+(cy+.35*r)+' Q'+cx+' '+(cy-1.05*r)+' '+(cx+r)+' '+(cy+.35*r)+'"/>'
      +'<path class="e-sleep" '+st+' d="M'+(cx-r)+' '+(cy-.1*r)+' Q'+cx+' '+(cy+.85*r)+' '+(cx+r)+' '+(cy-.1*r)+'"/>'
      +'<path class="e-sq" '+st+' d="M'+(cx-s*.75*r)+' '+(cy-.7*r)+' L'+(cx+s*.65*r)+' '+cy+' L'+(cx-s*.75*r)+' '+(cy+.7*r)+'"/>'
      +'<path class="e-dizzy" '+st.replace(r*.34,r*.2)+' d="'+sp+'"/>';
  });
  svg.innerHTML=defs+"</defs>"+body;
  EYES=[...svg.querySelectorAll(".look")].map(g=>({look:g,lid:g.querySelector(".lid"),r:+g.dataset.r}));
}

// --- อารมณ์ของตา ---
const pet=$("mj-pet"); let tempUntil=0, lastNear=Date.now(), lastMouse=0;
function baseEyes(){const st=$("mj").dataset.state;
  if(st==="waiting")return "big"; if(st==="done")return "happy";
  if(st==="idle"&&Date.now()-lastNear>9000)return "sleep"; return "open";}
function setEyes(m,ms){pet.dataset.eyes=m; tempUntil=ms?Date.now()+ms:0; if(ms)setTimeout(syncEyes,ms+20)}
function syncEyes(){if(Date.now()<tempUntil)return; pet.dataset.eyes=baseEyes()}
const _setState=setState; setState=s=>{_setState(s); tempUntil=0; syncEyes()};
setInterval(syncEyes,1000);

// --- กะพริบตา (สุ่มจังหวะ บางทีกะพริบสองที) ---
function blink(){EYES.forEach(e=>e.lid.classList.add("shut"));setTimeout(()=>EYES.forEach(e=>e.lid.classList.remove("shut")),110)}
(function loop(){const m=pet.dataset.eyes; if(m==="open"||m==="big"){blink(); if(Math.random()<.25)setTimeout(blink,260)} setTimeout(loop,2200+Math.random()*3800)})();

// --- มองตามเมาส์ / มองตามสถานะ / เหลือบมองเอง ---
const clamp=v=>Math.max(-1,Math.min(1,v));
function gaze(gx,gy){EYES.forEach(e=>e.look.style.transform="translate("+(gx*e.r*.38)+"px,"+(gy*e.r*.3)+"px)")}
addEventListener("pointermove",e=>{
  const r=pet.getBoundingClientRect(), dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height*.4), d=Math.hypot(dx,dy);
  lastMouse=Date.now(); if(d<450){ if(pet.dataset.eyes==="sleep"){setEyes("big",500);} lastNear=Date.now(); }
  const st=$("mj").dataset.state; if(st==="thinking"||st==="typing")return;
  gaze(clamp(dx/260),clamp(dy/260));
});
setInterval(()=>{const st=$("mj").dataset.state, t=Date.now();
  if(st==="thinking") gaze(Math.random()<.5?-.6:.6,-.75);
  else if(st==="typing") gaze((Math.random()-.5)*.8,.7);
  else if(t-lastMouse>2500) gaze(Math.random()<.35?0:(Math.random()-.5)*1.4,(Math.random()-.5)*.8);
},1400);

/* ===== ลูกเล่นตอนแตะ ===== */
const rand=a=>a[Math.floor(Math.random()*a.length)];
const LINES=["แตะทำไมน้าา 🙈","มีอะไรให้ช่วยไหมคะ~","ฮิฮิ 💜","อย่าจิ้มแรงน้า~","พร้อมช่วยเสมอเลย!"];
function act(n){const el=$("mj-act");el.className="act";void el.offsetWidth;el.classList.add(n);if(n!=="squish")el.addEventListener("animationend",()=>el.classList.remove(n),{once:true})}
let sayT; function say(t){const b=$("mj-say");b.textContent=t;b.classList.add("show");clearTimeout(sayT);sayT=setTimeout(()=>b.classList.remove("show"),1800)}
function burst(e,emo,n){for(let i=0;i<n;i++){const f=document.createElement("span");f.className="fxp";f.textContent=emo;f.style.left=(e.clientX-10)+"px";f.style.top=(e.clientY-14)+"px";f.style.setProperty("--dx",(Math.random()*90-45)+"px");f.style.animationDelay=(i*70)+"ms";R.appendChild(f);setTimeout(()=>f.remove(),1300+i*70)}}
function toggleChat(){const box=$("mj-box");box.classList.toggle("open");
  if(box.classList.contains("open")){if(!$("mj-log").children.length)add(greet(),"b");$("mj-in").focus()}}
const L=$("mj-launcher"); L.onclick=null;
L.addEventListener("click",e=>{if(e.detail===0)toggleChat()}); // กดด้วยคีย์บอร์ด
let taps=0,tapT,pressT,longDone=false;
L.addEventListener("pointerdown",()=>{longDone=false;lastNear=Date.now();
  pressT=setTimeout(()=>{longDone=true;act("squish");setEyes("sq",60000);say("ฮึบบบ…!")},550)});
L.addEventListener("pointerleave",()=>clearTimeout(pressT));
L.addEventListener("pointerup",e=>{clearTimeout(pressT);
  if(longDone){act("pop");setEyes("happy",1200);burst(e,"⭐",6);say(rand(["ปึ๋ง! ✨","เด้งดึ๋ง~","ว้าว ลอยเลย!"]));return}
  taps++; clearTimeout(tapT);
  if(taps>=5){taps=0;act("dizzy");setEyes("dizzy",1800);burst(e,"💫",4);say("งงแล้วน้าา~ 😵‍💫");return}
  act("hop");petMove("handsup",700);setEyes("happy",700);burst(e,rand(["💜","💖","✨","🌸"]),3); if(taps>1)say(rand(LINES));
  tapT=setTimeout(()=>{if(taps===1)toggleChat();taps=0},330);
});
// ลูบหัว = เอาเมาส์ถูไปมาบนตัวน้อง
let rub={x:null,dir:0,flips:0,t:0},petCool=0;
L.addEventListener("pointerenter",()=>{rub.x=null;if(pet.dataset.eyes==="open")setEyes("big",450)});
L.addEventListener("pointermove",e=>{
  if(rub.x===null){rub.x=e.clientX;return} const dx=e.clientX-rub.x; if(Math.abs(dx)<6)return;
  const d=Math.sign(dx); if(d!==rub.dir){if(Date.now()-rub.t>800)rub.flips=0;rub.flips++;rub.t=Date.now();rub.dir=d} rub.x=e.clientX;
  if(rub.flips>=5&&Date.now()>petCool){petCool=Date.now()+2500;rub.flips=0;pet.classList.add("blushing");setEyes("happy",1700);act("wiggle");burst(e,"💕",4);say(rand(["ฮิฮิ จั๊กจี้~","ชอบจัง 💕","ลูบอีก ลูบอีก~"]));setTimeout(()=>pet.classList.remove("blushing"),1900)}
});
setState("idle");

}
if(document.body)start(); else document.addEventListener("DOMContentLoaded",start);
})();
