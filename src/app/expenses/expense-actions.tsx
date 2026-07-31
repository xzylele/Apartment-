"use client";

import { Pencil, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { archiveExpense, updateExpense } from "./actions";
import { FormStatus } from "@/components/form-status";
import { useFeedback } from "@/components/feedback-provider";

type Expense = { id: string; expense_date: string; category: string; description: string | null; amount: number };

export function ExpenseActions({ expense, canArchive }: { expense: Expense; canArchive: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const feedback = useFeedback();

  const save = (formData: FormData) => startTransition(async () => {
    const result = await updateExpense(expense.id, { date: String(formData.get("date")), category: String(formData.get("category")), description: String(formData.get("description")), amount: Number(formData.get("amount")) });
    if (result.error) { setError(result.error); return; }
    setError(""); setOpen(false); feedback.toast(result.success ?? "แก้ไขรายจ่ายแล้ว");
  });

  const archive = async () => {
    const accepted = await feedback.confirm({ title: "ปิดใช้งานรายจ่าย?", description: "รายการจะไม่แสดงในหน้ารายจ่าย แต่ยังคงอยู่ในประวัติระบบ", confirmLabel: "ปิดใช้งาน", destructive: true });
    if (!accepted) return;
    startTransition(async () => { const result = await archiveExpense(expense.id); feedback.toast(result.error ?? result.success ?? "ดำเนินการแล้ว", result.error ? "error" : "success"); });
  };

  return <>
    <div className="flex gap-1"><button type="button" onClick={() => setOpen(true)} aria-label="แก้ไขรายจ่าย" className="grid h-10 w-10 place-items-center rounded-lg text-teal-700 hover:bg-teal-50"><Pencil size={16}/></button>{canArchive && <button type="button" onClick={archive} disabled={pending} aria-label="ปิดใช้งานรายจ่าย" className="grid h-10 w-10 place-items-center rounded-lg text-rose-700 hover:bg-rose-50"><Trash2 size={16}/></button>}</div>
    {open && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={() => setOpen(false)}><form action={save} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><h2 className="font-bold">แก้ไขรายจ่าย</h2><button type="button" aria-label="ปิด" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-lg"><X/></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm">วันที่<input name="date" type="date" required defaultValue={expense.expense_date} className="mt-1 w-full rounded border p-2"/></label><label className="text-sm">หมวดหมู่<input name="category" required defaultValue={expense.category} className="mt-1 w-full rounded border p-2"/></label><label className="text-sm sm:col-span-2">รายละเอียด<textarea name="description" defaultValue={expense.description ?? ""} className="mt-1 w-full rounded border p-2"/></label><label className="text-sm">จำนวนเงิน<input name="amount" type="number" min="0.01" step="0.01" required defaultValue={expense.amount} className="mt-1 w-full rounded border p-2"/></label></div><FormStatus message={error}/><div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border px-4 py-2">ยกเลิก</button><button disabled={pending} className="rounded-xl bg-teal-600 px-4 py-2 text-white">{pending ? "กำลังบันทึก..." : "บันทึก"}</button></div></form></div>}
  </>;
}
