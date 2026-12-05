"use client";

import { WorkflowContext } from "@/components/workflow-context";
import { FormStatus } from "@/components/form-status";
import { bangkokMonth, validMonth, workflowHref } from "@/lib/workflow";
import { ArrowRight, CheckCircle2, Droplets, Gauge, Search, Zap } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useRef, useState } from "react";
import { saveMeterReading, type MeterFormState } from "./actions";

type Room = { id: string; room_number: string; occupied: boolean; tenant_name: string | null };
type Reading = { roomId: string; month: string; water: number; electric: number };

export function MeterForm({ rooms, readings, initialMonth = bangkokMonth(), initialRoomId }: {
  rooms: Room[]; readings: Reading[]; initialMonth?: string; initialRoomId?: string;
}) {
  const [selected, setSelected] = useState(rooms.find(room => room.id === initialRoomId)?.id ?? rooms.find(room => room.occupied && !readings.some(reading => reading.roomId === room.id && reading.month === initialMonth))?.id ?? rooms[0]?.id ?? "");
  const [month, setMonth] = useState(initialMonth);
  const [saved, setSaved] = useState<Reading[]>([]);
  const [water, setWater] = useState("");
  const [electric, setElectric] = useState("");
  const [query, setQuery] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const waterInput = useRef<HTMLInputElement>(null);
  const allReadings = useMemo(() => [...saved, ...readings], [saved, readings]);
  const recorded = new Set(allReadings.filter(item => item.month === month).map(item => item.roomId));
  const occupied = rooms.filter(room => room.occupied);
  const completed = occupied.filter(room => recorded.has(room.id)).length;
  const current = rooms.find(room => room.id === selected);
  const last = allReadings.filter(item => item.roomId === selected && item.month < month).sort((a,b) => b.month.localeCompare(a.month))[0];
  const done = recorded.has(selected);
  const visible = rooms.filter(room => `${room.room_number} ${room.tenant_name ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()) && (!onlyMissing || (room.occupied && !recorded.has(room.id))));
  const changeRoom = (id: string) => { setSelected(id); setWater(""); setElectric(""); };
  const [state, action, pending] = useActionState(async (previous: MeterFormState, data: FormData) => {
    const result = await saveMeterReading(previous, data);
    if (result.success) {
      const roomId = String(data.get("roomId"));
      const savedMonth = String(data.get("month"));
      setSaved(items => [{ roomId, month: savedMonth, water: Number(data.get("waterCurrent")), electric: Number(data.get("electricCurrent")) }, ...items]);
      setWater(""); setElectric("");
      if (data.get("intent") === "next") {
        const next = occupied.find(room => room.id !== roomId && !recorded.has(room.id));
        if (next) { setSelected(next.id); requestAnimationFrame(() => waterInput.current?.focus()); }
      }
      return { success: `บันทึกห้อง ${rooms.find(room => room.id === roomId)?.room_number ?? ""} รอบ ${savedMonth} แล้ว` };
    }
    return result;
  }, {});
  if (!rooms.length) return <section className="rounded-2xl bg-white p-6"><p className="font-semibold">ยังไม่มีห้องให้จดมิเตอร์</p><Link href="/rooms" className="secondary-button mt-3">ไปเพิ่มห้องพัก</Link></section>;
  const waterError = water !== "" && Number(water) < (last?.water ?? 0);
  const electricError = electric !== "" && Number(electric) < (last?.electric ?? 0);
  return <><WorkflowContext month={validMonth(month)?month:initialMonth} roomId={selected} step="meters"/><section className="overflow-hidden rounded-2xl bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><div className="flex items-center gap-3"><span className="page-icon"><Gauge size={20}/></span><div><h2 className="font-bold">บันทึกเลขมิเตอร์</h2><p className="text-sm text-slate-500">จดแล้ว {completed}/{occupied.length} ห้องที่มีผู้เช่า</p></div></div><span className="status-badge" data-tone={completed===occupied.length?"success":"warning"}>เหลือ {occupied.length-completed} ห้อง</span></div>
    <form action={action} className="p-5">
      <input type="hidden" name="roomId" value={selected}/>
      <fieldset disabled={pending}>
        <div className="grid gap-3 sm:grid-cols-[180px_1fr_auto]"><label className="text-sm font-medium">รอบเดือน<input type="month" name="month" required value={month} onChange={event => { setMonth(event.target.value); setWater(""); setElectric(""); }} className="mt-1 w-full rounded-xl border px-3 py-2"/></label><label className="text-sm font-medium">ค้นหาห้อง<div className="relative mt-1"><Search size={17} className="absolute left-3 top-3.5 text-slate-500"/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="เลขห้องหรือชื่อผู้เช่า" className="w-full rounded-xl border py-2 pl-10 pr-3"/></div></label><button type="button" aria-pressed={onlyMissing} onClick={()=>setOnlyMissing(!onlyMissing)} className={`secondary-button sm:self-end ${onlyMissing?"!border-teal-600 !text-teal-700":""}`}>เฉพาะห้องที่ยังไม่จด</button></div>
        <div className="my-5 grid max-h-60 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8" aria-label="เลือกห้อง">{visible.map(room=><button key={room.id} type="button" aria-pressed={selected===room.id} onClick={()=>changeRoom(room.id)} className={`rounded-xl border p-3 text-left ${selected===room.id?"border-teal-600 bg-teal-50 ring-1 ring-teal-600":"border-slate-200"}`}><span className="flex items-center justify-between gap-1 font-bold">{room.room_number}{recorded.has(room.id)&&<CheckCircle2 size={15} className="text-teal-700"/>}</span><span className="mt-1 block text-xs text-slate-500">{recorded.has(room.id)?"จดแล้ว":room.occupied?"รอจด":"ห้องว่าง"}</span></button>)}</div>
        {!visible.length&&<p className="empty-message">ไม่พบห้องตามตัวกรอง <button type="button" className="text-teal-700 underline" onClick={()=>{setQuery("");setOnlyMissing(false);}}>แสดงทุกห้อง</button></p>}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-lg font-bold">ห้อง {current?.room_number ?? "—"}</h3><p className="text-sm text-slate-500">{current?.tenant_name ?? "ห้องว่าง · สามารถบันทึกการใช้น้ำและไฟได้"}</p></div>{done&&<span className="status-badge" data-tone="success">จดรอบนี้แล้ว</span>}</div>
        {done?<div className="rounded-xl bg-teal-50 p-4 text-sm text-teal-800"><p>บันทึกมิเตอร์รอบนี้แล้ว หากต้องการแก้ไขให้เลือกจากประวัติด้านล่าง</p><Link href={workflowHref("/invoices",{month,roomId:selected},"invoice-form")} className="secondary-button mt-3">ตรวจยอดและออกบิล <ArrowRight size={16}/></Link></div>:<div className="meter-entry-grid">
          <div className="meter-entry-card"><label htmlFor="water-current" className="flex items-center gap-2"><Droplets size={18} className="text-blue-700"/>เลขน้ำปัจจุบัน</label><input ref={waterInput} id="water-current" name="waterCurrent" type="number" inputMode="decimal" min={last?.water??0} step="0.01" required value={water} onChange={event=>setWater(event.target.value)} placeholder="0.00" aria-invalid={waterError} aria-describedby="water-help"/><div id="water-help" className="meter-entry-meta"><span>ครั้งก่อน {last?.water??0}</span><b>{waterError?"ต้องไม่น้อยกว่าครั้งก่อน":water?`ใช้ ${(Number(water)-(last?.water??0)).toLocaleString("th-TH")} หน่วย`:"— หน่วย"}</b></div></div>
          <div className="meter-entry-card"><label htmlFor="electric-current" className="flex items-center gap-2"><Zap size={18} className="text-amber-700"/>เลขไฟปัจจุบัน</label><input id="electric-current" name="electricCurrent" type="number" inputMode="decimal" min={last?.electric??0} step="0.01" required value={electric} onChange={event=>setElectric(event.target.value)} placeholder="0.00" aria-invalid={electricError} aria-describedby="electric-help"/><div id="electric-help" className="meter-entry-meta"><span>ครั้งก่อน {last?.electric??0}</span><b>{electricError?"ต้องไม่น้อยกว่าครั้งก่อน":electric?`ใช้ ${(Number(electric)-(last?.electric??0)).toLocaleString("th-TH")} หน่วย`:"— หน่วย"}</b></div></div>
        </div>}
      </fieldset>
      <FormStatus message={state.error}/><FormStatus message={state.success} tone="success"/>
      {!done&&<div className="form-action-bar"><p className="text-sm text-slate-500">บันทึกสำหรับห้อง {current?.room_number} เท่านั้น</p><div className="flex flex-wrap gap-2"><button type="submit" name="intent" value="save" disabled={pending||waterError||electricError||!validMonth(month)} className="secondary-button">{pending?"กำลังบันทึก...":"บันทึกห้องนี้"}</button><button type="submit" name="intent" value="next" disabled={pending||waterError||electricError||!validMonth(month)} className="primary-button">บันทึกและห้องถัดไป <ArrowRight size={16}/></button></div></div>}
    </form>
  </section></>;
}
