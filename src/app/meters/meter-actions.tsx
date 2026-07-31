"use client";

import { Pencil, X } from "lucide-react";
import { useState, useTransition } from "react";
import { updateMeterReading } from "./actions";
import { useFeedback } from "@/components/feedback-provider";
import { FormStatus } from "@/components/form-status";

type Reading = { id: string; room_id: string; reading_month: string; water_previous: number; water_current: number; electric_previous: number; electric_current: number };
export function MeterActions({ reading }: { reading: Reading }) {
  const [open, setOpen] = useState(false); const [error, setError] = useState(""); const [pending, startTransition] = useTransition(); const feedback = useFeedback();
  const save = (formData: FormData) => startTransition(async () => { const result = await updateMeterReading(reading.id, reading.room_id, reading.reading_month, Number(formData.get("waterCurrent")), Number(formData.get("electricCurrent"))); if (result.error) { setError(result.error); return; } setError(""); setOpen(false); feedback.toast(result.success ?? "บันทึกเลขมิเตอร์แล้ว"); });
  return <><button type="button" onClick={() => setOpen(true)} aria-label="แก้ไขเลขมิเตอร์" className="grid h-10 w-10 place-items-center rounded-lg text-teal-700 hover:bg-teal-50"><Pencil size={16}/></button>{open && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={() => setOpen(false)}><form action={save} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><div><h2 className="font-bold">แก้ไขเลขมิเตอร์</h2><p className="text-sm text-slate-500">เดือน {reading.reading_month.slice(0, 7)}</p></div><button type="button" aria-label="ปิด" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center"><X/></button></div><div className="mt-5 grid gap-4"><label className="text-sm">เลขมิเตอร์น้ำ<input name="waterCurrent" type="number" min={reading.water_previous} step="0.01" required defaultValue={reading.water_current} className="mt-1 w-full rounded border p-2"/></label><label className="text-sm">เลขมิเตอร์ไฟ<input name="electricCurrent" type="number" min={reading.electric_previous} step="0.01" required defaultValue={reading.electric_current} className="mt-1 w-full rounded border p-2"/></label></div><p className="mt-3 text-xs text-slate-500">ไม่สามารถแก้ไขได้หากออกใบแจ้งหนี้ของเดือนนี้แล้ว</p><FormStatus message={error}/><div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border px-4 py-2">ยกเลิก</button><button disabled={pending} className="rounded-xl bg-teal-600 px-4 py-2 text-white">{pending ? "กำลังบันทึก..." : "บันทึก"}</button></div></form></div>}</>;
}
