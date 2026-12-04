"use client";

import { Dialog } from "@/components/dialog";
import { WorkflowContext } from "@/components/workflow-context";
import { FormStatus } from "@/components/form-status";
import { bangkokMonth, validMonth, workflowHref } from "@/lib/workflow";
import { ArrowRight, CheckCircle2, ChevronDown, FilePlus2, Loader2, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { generateSelectedInvoices, previewInvoices, type InvoicePreviewItem, type InvoiceState } from "./actions";

const money = (value: number) => `฿${value.toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const dueFor = (month: string, day: number) => {
  if (!validMonth(month)) return "";
  const [year, monthNumber] = month.split("-").map(Number);
  const dueDay = Math.max(1, Math.min(day, new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()));
  return `${month}-${String(dueDay).padStart(2,"0")}`;
};

export function InvoiceForm({ defaultDueDay, initialMonth = bangkokMonth(), initialRoomId, initiallyOpen = false }: {
  defaultDueDay: number; initialMonth?: string; initialRoomId?: string; initiallyOpen?: boolean;
}) {
  const [open,setOpen] = useState(initiallyOpen);
  const [month,setMonth] = useState(initialMonth);
  return <><WorkflowContext month={validMonth(month)?month:initialMonth} roomId={initialRoomId} step="invoices"/><section className="overflow-hidden rounded-2xl bg-white">
    <button type="button" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="invoice-preview" className="flex w-full items-center justify-between gap-3 p-5 text-left"><span className="flex items-center gap-3"><span className="page-icon"><FilePlus2 size={20}/></span><span><b className="block">ตรวจยอดและออกบิล</b><small className="text-slate-500">เลือกห้อง ตรวจค่าใช้จ่าย แล้วจึงยืนยัน</small></span></span><ChevronDown size={19} className={open?"rotate-180":""}/></button>
    {open&&<div id="invoice-preview" className="border-t"><div className="p-5 pb-0"><label className="text-sm font-medium">รอบบิล<input type="month" value={month} onChange={event=>setMonth(event.target.value)} className="mt-1 block rounded-xl border px-3 py-2"/></label></div>{validMonth(month)?<InvoicePreview key={month} month={month} defaultDueDay={defaultDueDay} initialRoomId={initialRoomId}/>:<p role="alert" className="p-5 text-sm text-rose-700">เลือกเดือนเพื่อคำนวณยอดบิล</p>}</div>}
  </section></>;
}

function InvoicePreview({ month, defaultDueDay, initialRoomId }: { month: string; defaultDueDay: number; initialRoomId?: string }) {
  const [items,setItems] = useState<InvoicePreviewItem[]>([]);
  const [selected,setSelected] = useState<Set<string>>(new Set());
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [revision,setRevision] = useState(0);
  const [confirm,setConfirm] = useState(false);
  const [dueDate,setDueDate] = useState(dueFor(month,defaultDueDay));
  const [state,action,pending] = useActionState(async (previous: InvoiceState, data: FormData) => {
    const result = await generateSelectedInvoices(previous,data);
    if (result.success) { setConfirm(false); setLoading(true); setRevision(value=>value+1); }
    return result;
  }, {});
  useEffect(()=>{
    let active = true;
    previewInvoices(month).then(result=>{
      if (!active) return;
      setItems(result.items); setError(result.error??"");
      setSelected(previous=>new Set(result.items.filter(item=>item.hasMeter&&!item.existingInvoice&&(revision===0?(!initialRoomId||item.roomId===initialRoomId):previous.has(item.roomId))).map(item=>item.roomId)));
    }).catch(()=>{if(active)setError("โหลดตัวอย่างบิลไม่สำเร็จ กรุณาลองใหม่");}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[month,initialRoomId,revision]);
  const ready = items.filter(item=>item.hasMeter&&!item.existingInvoice);
  const missing = items.filter(item=>!item.hasMeter&&!item.existingInvoice);
  const selectedItems = items.filter(item=>selected.has(item.roomId));
  const total = selectedItems.reduce((sum,item)=>sum+item.totalAmount,0);
  const filtered = items.filter(item=>`${item.roomNumber} ${item.tenantName}`.toLowerCase().includes(query.trim().toLowerCase()));
  const toggle = (id: string) => setSelected(current=>{const next=new Set(current);if(next.has(id))next.delete(id);else next.add(id);return next;});
  const reload = () => {setLoading(true);setError("");setRevision(value=>value+1);};
  const status = (item: InvoicePreviewItem) => item.existingInvoice?"มีบิลแล้ว":item.hasMeter?"พร้อมออกบิล":"ยังไม่จดมิเตอร์";
  return <div>
    <div className="grid gap-4 p-5 sm:grid-cols-[1fr_auto]"><div className="flex flex-wrap gap-2"><span className="status-badge" data-tone="success">พร้อม {ready.length} ห้อง</span><span className="status-badge" data-tone="warning">รอจดมิเตอร์ {missing.length} ห้อง</span><span className="status-badge">มีบิลแล้ว {items.filter(item=>item.existingInvoice).length} ห้อง</span></div><button type="button" onClick={reload} disabled={loading} className="secondary-button"><RefreshCw size={16} className={loading?"animate-spin":""}/>ตรวจสอบใหม่</button></div>
    {initialRoomId&&<p className="mx-5 mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-800">{items.find(item=>item.roomId===initialRoomId)?`เปิดจากห้อง ${items.find(item=>item.roomId===initialRoomId)?.roomNumber} · เลือกเฉพาะห้องนี้ให้เมื่อพร้อมออกบิล`:loading?"กำลังค้นหาห้องที่เลือก...":"ไม่พบสัญญาที่ออกบิลได้สำหรับห้องที่เลือก"}</p>}
    {loading?<p role="status" className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><Loader2 className="animate-spin" size={18}/>กำลังคำนวณค่าใช้จ่าย...</p>:error?<FormStatus message={error} className="mx-5"/>:!items.length?<p className="empty-message">ยังไม่มีสัญญาเช่าที่ออกบิลได้ในรอบนี้</p>:<>
      <div className="flex flex-wrap items-center justify-between gap-3 border-y bg-slate-50 p-4"><label className="relative min-w-0 flex-1"><span className="sr-only">ค้นหาห้องในตัวอย่างบิล</span><Search size={17} className="absolute left-3 top-3.5 text-slate-500"/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="ค้นหาห้องหรือชื่อผู้เช่า" className="w-full rounded-xl border py-2 pl-10 pr-3"/></label><div className="flex gap-3 text-sm"><button type="button" onClick={()=>setSelected(new Set(ready.map(item=>item.roomId)))} className="text-teal-700">เลือกที่พร้อมทั้งหมด</button><button type="button" onClick={()=>setSelected(new Set())} className="text-slate-500">ล้างการเลือก</button></div></div>
      {!filtered.length&&<p role="status" className="empty-message">ไม่พบห้องตามคำค้น</p>}
      <div className="grid gap-3 p-4 md:hidden">{filtered.map(item=><div key={item.roomId} className={`rounded-xl border p-4 ${selected.has(item.roomId)?"border-teal-600 bg-teal-50/60":"border-slate-200"}`}><label className="flex items-start gap-3"><input type="checkbox" aria-label={`เลือกห้อง ${item.roomNumber}`} checked={selected.has(item.roomId)} disabled={!item.hasMeter||item.existingInvoice} onChange={()=>toggle(item.roomId)} className="mt-1"/><span className="flex-1"><b>ห้อง {item.roomNumber}</b><small className="block text-slate-500">{item.tenantName}</small></span><b>{money(item.totalAmount)}</b></label><dl className="mt-3 grid grid-cols-3 gap-2 text-sm"><div><dt className="text-slate-500">ค่าเช่า</dt><dd>{money(item.rentAmount)}</dd></div><div><dt className="text-slate-500">ค่าน้ำ</dt><dd>{item.hasMeter?money(item.waterAmount):"—"}</dd></div><div><dt className="text-slate-500">ค่าไฟ</dt><dd>{item.hasMeter?money(item.electricAmount):"—"}</dd></div></dl><div className="mt-3 flex items-center justify-between gap-2"><span className="status-badge" data-tone={item.existingInvoice?undefined:item.hasMeter?"success":"warning"}>{status(item)}</span>{!item.hasMeter&&!item.existingInvoice&&<Link href={workflowHref("/meters",{month,roomId:item.roomId},"meter-form")} className="text-sm text-teal-700">จดมิเตอร์ →</Link>}</div></div>)}</div>
      <div className="hidden max-h-[480px] overflow-auto md:block"><table className="min-w-full text-left text-sm"><thead className="sticky top-0"><tr><th className="p-4"><span className="sr-only">เลือก</span></th><th className="p-4">ห้อง / ผู้เช่า</th><th className="p-4 text-right">ค่าเช่า</th><th className="p-4 text-right">ค่าน้ำ</th><th className="p-4 text-right">ค่าไฟ</th><th className="p-4 text-right">รวม</th><th className="p-4">สถานะ</th></tr></thead><tbody>{filtered.map(item=><tr key={item.roomId} className={selected.has(item.roomId)?"bg-teal-50/60":""}><td className="p-4"><input type="checkbox" aria-label={`เลือกห้อง ${item.roomNumber}`} checked={selected.has(item.roomId)} disabled={!item.hasMeter||item.existingInvoice} onChange={()=>toggle(item.roomId)}/></td><td className="p-4"><b>ห้อง {item.roomNumber}</b><small className="block text-slate-500">{item.tenantName}</small></td><td className="p-4 text-right">{money(item.rentAmount)}</td><td className="p-4 text-right">{item.hasMeter?money(item.waterAmount):"—"}</td><td className="p-4 text-right">{item.hasMeter?money(item.electricAmount):"—"}</td><td className="p-4 text-right font-bold">{money(item.totalAmount)}</td><td className="p-4"><span className="status-badge" data-tone={item.existingInvoice?undefined:item.hasMeter?"success":"warning"}>{status(item)}</span>{!item.hasMeter&&!item.existingInvoice&&<Link href={workflowHref("/meters",{month,roomId:item.roomId},"meter-form")} className="mt-1 block text-teal-700">จดมิเตอร์ →</Link>}</td></tr>)}</tbody></table></div>
    </>}
    <div className="border-t p-5"><FormStatus message={state.error}/><FormStatus message={state.success} tone="success"/><div className="flex flex-wrap items-end justify-between gap-4"><label className="text-sm font-medium">วันครบกำหนด<input type="date" required value={dueDate} onChange={event=>setDueDate(event.target.value)} className="mt-1 block rounded-xl border px-3 py-2"/></label><div className="text-right"><p className="mb-2 text-sm">เลือก <b>{selected.size} ห้อง</b> · รวม <b>{money(total)}</b></p><button type="button" disabled={!selected.size||loading||Boolean(error)||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)} onClick={()=>setConfirm(true)} className="primary-button">ตรวจสอบก่อนยืนยัน <ArrowRight size={16}/></button></div></div></div>
    <Dialog open={confirm} onClose={()=>{if(!pending)setConfirm(false);}} title="ยืนยันออกใบแจ้งหนี้"><form action={action} className="p-5"><input type="hidden" name="month" value={month}/><input type="hidden" name="dueDate" value={dueDate}/>{[...selected].map(id=><input key={id} type="hidden" name="roomIds" value={id}/>)}<div className="flex items-center gap-3 rounded-xl bg-teal-50 p-4 text-teal-800"><CheckCircle2 size={24}/><div><b>{selected.size} ห้อง · {money(total)}</b><p className="text-sm">ครบกำหนด {dueDate?new Date(`${dueDate}T00:00:00+07:00`).toLocaleDateString("th-TH",{timeZone:"Asia/Bangkok"}):"—"}</p></div></div><div className="my-4 max-h-48 overflow-auto">{selectedItems.map(item=><div key={item.roomId} className="detail-row"><span>ห้อง {item.roomNumber}</span><b>{money(item.totalAmount)}</b></div>)}</div><p className="text-sm text-slate-500">ระบบจะตรวจข้อมูลล่าสุดก่อนสร้างใบแจ้งหนี้จริง</p><FormStatus message={state.error}/><div className="form-action-bar"><button type="button" disabled={pending} className="secondary-button" onClick={()=>setConfirm(false)}>กลับไปตรวจสอบ</button><button type="submit" disabled={pending} className="primary-button">{pending?"กำลังออกบิล...":"ยืนยันออกบิล"}</button></div></form></Dialog>
  </div>;
}
