"use client";
import { useEffect, useState, useTransition } from "react";
import { assetUpload, listMedia, moveMedia, saveMedia } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal, toast } from "@/components/ui/overlay";
import type { adminApi } from "@/lib/api/endpoints";
import { IMAGE_PRESETS, IMAGE_INPUT_TYPES, compressImage, checkImageFile, fmtBytes } from "@/lib/image-compress";
import { publicImageUrl } from "@/lib/storage-url";
import { getBrowserClient } from "@/lib/supabase/client";
import { mediaZip } from "@/lib/media-zip";

type Library = Awaited<ReturnType<typeof adminApi.media>>;
type Item = Library["items"][number];
const sizes = {category:"หมวดหมู่",product:"สินค้า",game:"ปกเกม",coin:"เหรียญ",operator:"เครือข่าย",banner:"แบนเนอร์"};

export function MediaPicker({onPick}:{onPick:(path:string)=>void}){
    const [open,setOpen]=useState(false);
    return <Modal open={open} onOpenChange={setOpen} title="เลือกรูปจากคลัง" size="lg" trigger={
        <button type="button" className="my-2 w-fit text-sm text-primary hover:underline">เลือกรูปจากคลัง</button>}>
        <MediaLibrary onPick={path=>{onPick(path);setOpen(false)}}/>
    </Modal>;
}

export function MediaLibrary({onPick}:{onPick?:(path:string)=>void}){
    const [folder,setFolder]=useState("ทั่วไป");
    const [preset,setPreset]=useState<keyof typeof sizes>("product");
    const [items,setItems]=useState<Library>();
    const [query,setQuery]=useState({page:1,q:""});
    const [selected,setSelected]=useState<Item[]>([]);
    const [pending,start]=useTransition();
    const [failed,setFailed]=useState(false);
    useEffect(()=>{
        let live=true;
        setFailed(false);
        const timer=setTimeout(()=>listMedia(query.page,query.q).then(result=>{
            if(!live)return;
            if(result.ok)setItems(result.data);
            else {setFailed(true);toast.error(result.message)}
        }).catch(()=>{if(live)setFailed(true)}),200);
        return ()=>{live=false;clearTimeout(timer)};
    },[query]);

    function upload(files:File[]){
        if(!files.length)return;
        if(!/^[\p{L}\p{M}0-9 _-]{1,60}$/u.test(folder.trim()))return toast.error("กรอกชื่อโฟลเดอร์ก่อนอัปโหลด");
        start(async()=>{
            let added=0,duplicate=0;
            for(const file of files){
                try{
                    const invalid=checkImageFile(file);
                    if(invalid) throw Error(invalid);
                    const img=await compressImage(file,IMAGE_PRESETS[preset]);
                    const signed=await assetUpload("library",img.type);
                    if(!signed.ok)throw Error(signed.message);
                    const {path,token}=signed.data;
                    const {error}=await getBrowserClient().storage.from("product-images").uploadToSignedUrl(path,token,img.blob,{contentType:img.type});
                    if(error)throw Error("อัปโหลดไม่ได้");
                    const result=await saveMedia({path,folder,label:file.name.slice(0,120)});
                    if(!result.ok)throw Error(result.message);
                    if(result.data.path===path)added++;else duplicate++;
                }catch(e){toast.error(file.name,{description:e instanceof Error?e.message:"อัปโหลดไม่ได้"})}
            }
            if(added || duplicate)toast.success(`เพิ่ม ${added} รูป · ใช้รูปเดิม ${duplicate} รูป`);
            setQuery({page:1,q:""});
        });
    }
    function organize(){
        start(async()=>{
            for(const row of selected){
                const result=await moveMedia({path:row.path,folder});
                if(!result.ok){toast.error(result.message);break}
            }
            setSelected([]);setQuery({page:1,q:""});
        });
    }
    function backup(){
        start(async()=>{
            try{
                const files=[];
                for(const row of selected){
                    const res=await fetch(publicImageUrl(row.path)!);
                    if(!res.ok)throw Error();
                    const data=await res.arrayBuffer();
                    if(data.byteLength!==row.bytes)throw Error();
                    files.push({name:row.folder+"/"+row.sha256.slice(0,12)+"-"+row.label.replace(/\.[^.]+$/,"").replace(/[^\p{L}\p{M}0-9_-]/gu,"_")+"."+row.path.split(".").at(-1),data});
                }
                const link=document.createElement("a");
                link.href=URL.createObjectURL(mediaZip(files));link.download="store-media.zip";link.click();
                setTimeout(()=>URL.revokeObjectURL(link.href),30000);
            }catch{toast.error("ดาวน์โหลดรูปไม่ครบ กรุณาลองใหม่")}
        })
    }
    const rows=items?.items??[];
    return <div className="space-y-4">
        {!onPick && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <Input aria-label="โฟลเดอร์" placeholder="ชื่อโฟลเดอร์" className="max-w-44" value={folder} maxLength={60} onChange={e=>setFolder(e.target.value)}/>
            <select className="rounded-xl border bg-card p-2 text-sm" aria-label="ขนาดรูป" value={preset} onChange={e=>setPreset(e.target.value as keyof typeof sizes)}>
                {Object.entries(sizes).map(([key,label])=><option key={key} value={key}>{label} · {IMAGE_PRESETS[key as keyof typeof sizes].label}</option>)}
            </select>
            <label className="cursor-pointer rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground focus-within:ring-2">
                {pending?"กำลังทำงาน…":"เพิ่มรูปหลายไฟล์"}
                <input className="sr-only" type="file" accept={IMAGE_INPUT_TYPES.join(",")} multiple disabled={pending} onChange={e=>{upload(Array.from(e.target.files??[]));e.target.value=""}}/>
            </label>
            <p className="w-full text-xs text-muted-foreground">ใช้เฉพาะรูปสาธารณะของร้าน · {items?.remaining==null?"ไม่ได้ตั้งเพดานพื้นที่":`เหลือ ${fmtBytes(items.remaining)}`} · เลือกรูปแล้วดาวน์โหลด ZIP เพื่อสำรองใน TeraBox ได้ รูปส่วนตัวให้สำรองผ่าน Google Photos บนมือถือ</p>
        </div>}
        <div className="flex flex-wrap items-center gap-2">
            <Input aria-label="ค้นหารูป" placeholder="ค้นหาชื่อรูปหรือโฟลเดอร์" maxLength={80} className="max-w-72" value={query.q} onChange={e=>setQuery({q:e.target.value,page:1})}/>
            {!onPick && rows.length>0 && <Button type="button" variant="outline" onClick={()=>setSelected(rows)}>เลือกหน้านี้</Button>}
            {!onPick && !!selected.length && <>
                <Button type="button" onClick={backup} disabled={pending}>ดาวน์โหลด ZIP ({selected.length})</Button>
                <Button type="button" variant="outline" onClick={organize} disabled={pending||!folder.trim()}>ย้ายไป {folder}</Button>
                <button type="button" onClick={()=>setSelected([])}>ล้างที่เลือก</button>
            </>}
        </div>
        {failed ? <button type="button" onClick={()=>setQuery({...query})}>โหลดใหม่</button> : !items?"กำลังโหลดรูป…":!rows.length?"ยังไม่มีรูปในคลัง":<div className={onPick?"grid grid-cols-2 gap-2 sm:grid-cols-3":"grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6"}>
            {rows.map(row=>{
                const active=selected.some(i=>i.path===row.path);
                return <button type="button" key={row.path} disabled={pending} aria-pressed={active}
                    className="min-w-0 overflow-hidden rounded-xl border border-border bg-card p-2 text-left text-sm hover:border-primary aria-pressed:ring-2 aria-pressed:ring-primary"
                    onClick={()=>onPick?onPick(row.path):setSelected(active?selected.filter(i=>i.path!==row.path):[...selected,row])}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- ภาพย่อใน Storage */}
                    <img src={publicImageUrl(row.path)!} alt="" loading="lazy" className="aspect-square w-full rounded-lg bg-muted object-contain"/>
                    <span className="block truncate pt-1">{row.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{row.folder} · {fmtBytes(row.bytes)}</span>
                </button>
            })}
        </div>}
        {items && items.meta.totalPages>1 && <div className="flex items-center gap-3">
            <Button type="button" disabled={query.page<=1} onClick={()=>setQuery({...query,page:query.page-1})}>ก่อนหน้า</Button>
            {query.page} / {items.meta.totalPages}
            <Button type="button" disabled={query.page>=items.meta.totalPages} onClick={()=>setQuery({...query,page:query.page+1})}>ถัดไป</Button>
        </div>}
    </div>
}
