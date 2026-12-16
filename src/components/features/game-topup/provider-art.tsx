import Image from "next/image";

const brands: Record<string, [string,string,string?]> = {
 "12CALL":["AIS","from-lime-300 to-emerald-700"], HAPPY:["dtac","from-sky-300 to-blue-700"],
 TRMV:["true","from-orange-400 to-red-700"], MY:["my by NT","from-amber-300 to-orange-600"],
 TMN:["TrueMoney","from-yellow-400 to-red-600"], ASIASOFT:["@Cash","from-sky-400 to-indigo-800"],
 RIOT:["Riot Games","from-red-400 to-rose-800","riotgames"], MOL:["Razer Gold","from-lime-500 to-neutral-900","razer"],
 ROBLOX:["Roblox","from-zinc-500 to-black","roblox"], STEAM:["Steam","from-sky-600 to-slate-900","steam"],
 STARBUCKS:["Starbucks","from-teal-500 to-emerald-900","starbucks"], PSN:["PlayStation","from-blue-500 to-blue-900","playstation"],
 LINE:["LINE","from-green-400 to-emerald-700","line"], BNET:["Battle.net","from-cyan-500 to-indigo-900","battledotnet"]
};

export function TokenArt({name,large=false}:{name:string;large?:boolean}) {
 const key=/บัตร|gift|cashcard/i.test(name)?"gift":/คูปอง|voucher|coupon|ticket|rov\b/i.test(name)?"coupon":/เพชร|diamond|gem|free fire|mobile legends|crystal|พอยต์/i.test(name)?"diamond":"coin";
 return <Image alt="" width={256} height={256} unoptimized src={`/topup/${key}.webp`} className={large?"w-[68%] transition-transform group-hover:scale-105":"mb-2 size-12"} />;
}

export function ProviderArt({company="",name}:{company?:string;name:string}){
 const brand=brands[company.split("-")[0]??""];
 const addon=company.endsWith("-AOP");
 return <div aria-hidden className={`absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br @container ${brand?.[1]??"from-pastel-pink to-pastel-lavender"}`}>
 {brand?<><span className="absolute -right-1/4 -top-1/4 size-4/5 rounded-full border-[6cqw] border-white/15"/>
 {brand[2]&&<Image alt="" src={`/topup/${brand[2]}.svg`} width={72} height={72} unoptimized className="mb-2 w-[32%] invert"/>}
 <strong className="z-10 text-[13cqw] font-bold tracking-tight text-white drop-shadow">{brand[0]}</strong>
 {!brand[2]&&<span className="mt-1 rounded-full bg-white px-[5cqw] py-1 text-[8cqw] font-semibold text-slate-800">{addon?"แพ็กเสริม":company==="TMN"||company==="ASIASOFT"?"บัตรเติมเงิน":"เติมเงิน"}</span>}</>
 :<><TokenArt name={name} large/><span className="max-w-[90%] truncate rounded-full bg-white/80 px-[5cqw] text-[7cqw] font-bold text-violet-900">{name.replace(/^เติมเกม\s*/,"")}</span></>}
 </div>
}
