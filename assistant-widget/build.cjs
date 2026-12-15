// สร้าง public/assistant/widget.js จาก source.html (ตัดส่วนเดโมออก ห่อด้วย Shadow DOM กัน CSS ชนกับเว็บ)
const fs=require('fs'),path=require('path');const s=fs.readFileSync(path.join(__dirname,'source.html'),'utf8');
const between=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw 'missing '+a;return s.slice(i+a.length,j)};
let css=between('<style>','</style>').split('\n').filter(l=>!/^\s*(body\{|\.demo|\.panel|\.chips|\.chip\{|\.chip\.on|code\{|\.chars)/.test(l)).join('\n')
  .replace(':root{',':host{all:initial;font-family:Prompt,system-ui,sans-serif;color:#26284a;');
css+='\n#mj,#mj button,#mj input{font-family:inherit}';
let html=between('<!-- ===== วิดเจ็ตน้องผู้ช่วย ===== -->','<script>').replace(/src="chars\/cat\.webp"/g,'src=""');
let js=between('<script>','</script>');
const R=(a,b,all)=>{if(!js.includes(a))throw 'missing js: '+a.slice(0,60);js=all?js.split(a).join(b):js.replace(a,b)};
R('const $ = id => document.getElementById(id);','const $ = id => R.getElementById(id);');
R('document.querySelectorAll(','R.querySelectorAll(',true);
js=js.split('document.querySelector(').join('R.querySelector(');
R('document.body.appendChild(f)','R.appendChild(f)');
R('"chars/"+','BASE+"chars/"+',true);
R("'<img src=\"chars/'+k+'.webp\"","'<img src=\"'+BASE+'chars/'+k+'.webp\"",true);
// ใช้โหมดเดียวกับภาพบนหน้าและ preload เมื่อรูปอยู่โดเมนเดียวกัน เพื่อไม่ดาวน์โหลดซ้ำตอนวาด canvas
R('im.src=BASE+"chars/"+c+".webp";','if(new URL(BASE,location.href).origin!==location.origin) im.crossOrigin="anonymous"; im.src=BASE+"chars/"+c+".webp";');
R('const P=await pixels(c), E=RIG[c],','const P=await pixels(c), E=RIG[c].map(e=>e.map(v=>v*P.W/ORIGW[c])),');
R('const pixCache={};','const ORIGW={cat:1086,bunny:1168,strawberry:1140,duck:1168,dino:1149,frog:1111,panda:1122,bear:1124};\nconst pixCache={};');
// ตัดส่วนเดโม
js=js.split('\n').filter(l=>!l.includes('$("stateChips")')&&!l.includes('$("charPick")')).join('\n');
const out=`/*! VARINZXIFY Vixie Crew assistant widget — อ่านอย่างเดียว ไม่มีสิทธิ์แก้ไขเว็บ */
(function(){
if(window.__vixieAssistant)return; window.__vixieAssistant=1;
var cs=document.currentScript; var BASE=(cs&&cs.dataset.base)||(cs?cs.src.replace(/[^/]*$/,""):"/assistant/");
function start(){
var host=document.createElement("div"); host.id="vixie-assistant"; document.body.appendChild(host);
var R=host.attachShadow({mode:"open"});
R.innerHTML="<style>"+${JSON.stringify(css)}+"</style>"+${JSON.stringify(html)};
${js}
}
if(document.body)start(); else document.addEventListener("DOMContentLoaded",start);
})();
`;
fs.writeFileSync(path.join(__dirname,'../public/assistant/widget.js'),out);console.log('widget.js',out.length,'bytes');
