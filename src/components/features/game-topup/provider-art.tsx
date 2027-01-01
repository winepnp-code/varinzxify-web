import Image from "next/image";

import { appIconOf } from "./app-icons";

const brands: Record<string, [string,string,string?]> = {
 "12CALL":["AIS","from-lime-300 to-emerald-700"], HAPPY:["dtac","from-sky-300 to-blue-700"],
 TRMV:["true","from-orange-400 to-red-700"], MY:["my by NT","from-amber-300 to-orange-600"],
 TMN:["TrueMoney","from-yellow-400 to-red-600"], ASIASOFT:["@Cash","from-sky-400 to-indigo-800"],
 RIOT:["Riot Games","from-red-400 to-rose-800","riotgames"], MOL:["Razer Gold","from-lime-500 to-neutral-900","razer"],
 ROBLOX:["Roblox","from-zinc-500 to-black","roblox"], STEAM:["Steam","from-sky-600 to-slate-900","steam"],
 STARBUCKS:["Starbucks","from-teal-500 to-emerald-900","starbucks"], PSN:["PlayStation","from-blue-500 to-blue-900","playstation"],
 LINE:["LINE","from-green-400 to-emerald-700","line"], BNET:["Battle.net","from-cyan-500 to-indigo-900","battledotnet"],
 // เกมที่ยังไม่มีไอคอนแอป (app-icons.ts) → ภาพชื่อเกม + โลโก้ (Simple Icons, CC0) หรือรูปเหรียญ/เพชร
 VALORANT:["Valorant","from-rose-500 to-slate-900","valorant"], LOL:["League of Legends","from-sky-700 to-slate-950","leagueoflegends"],
 RAINBOW6:["Rainbow Six","from-amber-500 to-slate-900","ubisoft"], MARVEL:["Marvel Rivals","from-red-500 to-indigo-950","token:diamond"],
 DIABLO:["Diablo IV","from-red-700 to-neutral-950","battledotnet"], OVERWATCH2:["Overwatch 2","from-orange-400 to-slate-800","battledotnet"],
 ROZERO:["Ragnarok Zero","from-sky-400 to-indigo-800","token:coin"],
 CTSIDE:["Counter:Side","from-cyan-500 to-slate-900","token:coin"], MUAA:["MU Archangel","from-amber-400 to-red-900","token:diamond"]
};

/** ชื่อแบรนด์ภาษาอังกฤษของค่าย (AIS, dtac, true…) → ช่องค้นหาใน game-grid.tsx ใช้หาคู่กับชื่อไทย */
export const brandName=(company="")=>brands[company.split("-")[0]??""]?.[0]??"";

export function TokenArt({name,large=false}:{name:string;large?:boolean}) {
 const key=/บัตร|gift|cashcard/i.test(name)?"gift":/คูปอง|voucher|coupon|ticket|rov\b/i.test(name)?"coupon":/เพชร|diamond|gem|free fire|mobile legends|crystal|พอยต์/i.test(name)?"diamond":"coin";
 return <Image alt="" width={256} height={256} unoptimized src={`/topup/${key}.webp`} className={large?"w-[68%] transition-transform group-hover:scale-105":"mb-2 size-12"} />;
}

/** ไอคอนแอปจริงของเกม/บัตร: พื้นหลังเป็นไอคอนเดียวกันแบบเบลอ + ไอคอนมุมมนตรงกลาง (รายชื่อใน app-icons.ts) */
function AppIconArt({src}:{src:string}){
 return <div aria-hidden className="absolute inset-0 grid place-items-center overflow-hidden bg-muted">
  <Image alt="" src={src} fill sizes="200px" className="scale-125 object-cover opacity-60 blur-xl"/>
  <Image alt="" src={src} width={256} height={256} className="relative w-[62%] rounded-[22%] shadow-lg ring-1 ring-black/5 transition-transform group-hover:scale-105"/>
 </div>;
}

export function ProviderArt({company="",name}:{company?:string;name:string}){
 // มีไอคอนแอปของค่ายนี้ → ใช้ไอคอนจริง · ไม่มี → ภาพแบรนด์/โทเคนแบบเดิม
 const icon=appIconOf(company);
 if(icon) return <AppIconArt src={icon}/>;
 const brand=brands[company.split("-")[0]??""];
 const addon=company.endsWith("-AOP");
 return <div aria-hidden className={`absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br @container ${brand?.[1]??"from-pastel-pink to-pastel-lavender"}`}>
 {brand?<><span className="absolute -right-1/4 -top-1/4 size-4/5 rounded-full border-[6cqw] border-white/15"/>
 {brand[2]?.startsWith("token:")?<Image alt="" src={`/topup/${brand[2].slice(6)}.webp`} width={256} height={256} className="z-10 w-[48%] drop-shadow-lg"/>
 :brand[2]&&<Image alt="" src={`/topup/${brand[2]}.svg`} width={72} height={72} unoptimized className="mb-2 w-[32%] invert"/>}
 <strong className={`z-10 max-w-[92%] text-center leading-tight ${brand[0].length>10?"text-[11cqw]":"text-[13cqw]"} font-bold tracking-tight text-white drop-shadow`}>{brand[0]}</strong>
 {!brand[2]&&<span className="mt-1 rounded-full bg-white px-[5cqw] py-1 text-[8cqw] font-semibold text-slate-800">{addon?"แพ็กเสริม":company==="TMN"||company==="ASIASOFT"?"บัตรเติมเงิน":"เติมเงิน"}</span>}</>
 :<><TokenArt name={name} large/><span className="max-w-[90%] truncate rounded-full bg-white/80 px-[5cqw] text-[7cqw] font-bold text-violet-900">{name.replace(/^เติมเกม\s*/,"")}</span></>}
 </div>
}
