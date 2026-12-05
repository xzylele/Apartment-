"use client";

import { WorkflowContext } from "@/components/workflow-context";
import { bangkokMonth } from "@/lib/workflow";
import { FormStatus } from "@/components/form-status";
import { SearchableSelect } from "@/components/searchable-select";
import { bangkokDateTimeInput } from "@/lib/bangkok-time";
import { usePreserveFormValues } from "@/lib/use-preserve-form-values";
import { BanknoteArrowDown, CalendarDays, CheckCircle2, CircleDollarSign, CreditCard, Paperclip, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { recordPayment, type PaymentState } from "./actions";
import { formatDate, formatMoney } from "@/lib/format";

type Invoice = { id: string; room_id: string; billing_month: string; invoice_number: string; outstanding: number; total_amount: number; due_date: string; room_number: string; tenant_name: string };
const initialState: PaymentState = {};
const nowLocal = () => bangkokDateTimeInput(new Date());
const field = "mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm";

export function PaymentForm({ invoices, initialInvoiceId, initialRoomId, initialMonth }: { invoices: Invoice[]; initialInvoiceId?: string; initialRoomId?: string; initialMonth?: string }) {
  const initial = initialInvoiceId ? invoices.find(invoice=>invoice.id===initialInvoiceId) : initialRoomId || initialMonth ? invoices.find(invoice=>(!initialRoomId||invoice.room_id===initialRoomId)&&(!initialMonth||invoice.billing_month.startsWith(initialMonth))) : undefined;
  const [selected, setSelected] = useState(initial?.id ?? "");
  const [amount, setAmount] = useState(initial?.outstanding ?? 0);
  const [state, action, pending] = useActionState(async (previous: PaymentState, data: FormData) => {
    const result = await recordPayment(previous,data);
    if(result.success) { setSelected(""); setAmount(0); }
    return result;
  }, initialState);const { attach: preserveRef, capture: preserveCapture } = usePreserveFormValues(state);
  const [paidAt, setPaidAt] = useState(nowLocal());
  const [method, setMethod] = useState("cash");
  const current = useMemo(() => invoices.find((invoice) => invoice.id === selected), [invoices, selected]);
  const invalidAmount = !current || amount <= 0 || amount > current.outstanding;

  if (!invoices.length && !state.success) return <section className="rounded-2xl border border-teal-100 bg-teal-50 p-6"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-teal-700"><CheckCircle2 size={21}/></span><div><h2 className="font-bold text-teal-900">ไม่มีบิลที่รอรับชำระ</h2><p className="mt-1 text-sm text-teal-800">ใบแจ้งหนี้ทั้งหมดชำระครบแล้ว หรือยังไม่มีบิลที่ออกให้ผู้เช่า</p></div></div></section>;

  return <><WorkflowContext month={current?.billing_month.slice(0,7)??initialMonth??bangkokMonth()} roomId={current?.room_id??initialRoomId} step="payments"/><section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700"><BanknoteArrowDown size={20}/></span><div><h2 className="font-bold">รับชำระเงิน</h2><p className="text-xs text-slate-500">เลือกบิล ตรวจสอบยอด แล้วบันทึกการรับเงิน</p></div></div>
    <form aria-busy={pending} ref={preserveRef} onSubmit={preserveCapture} action={action} className="p-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <div className="grid min-w-0 grid-cols-1 content-start gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><input type="hidden" name="invoiceId" value={selected}/><SearchableSelect label="เลือกใบแจ้งหนี้" placeholder="ค้นหาด้วยเลขห้อง ชื่อผู้เช่า หรือเลขบิล" value={selected} disabled={pending} onChange={value=>{const next=invoices.find(invoice=>invoice.id===value);setSelected(value);setAmount(next?.outstanding??0);}} options={invoices.map(invoice=>({value:invoice.id,label:"ห้อง "+invoice.room_number+" · "+invoice.tenant_name,detail:invoice.invoice_number+" · คงเหลือ "+invoice.outstanding.toLocaleString("th-TH")+" บาท"}))}/>{(initialInvoiceId||initialRoomId)&&!initial&&!state.success&&<p className="mt-2 text-sm text-amber-800">ไม่พบบิลที่รอรับชำระตามรายการที่เลือก กรุณาตรวจสอบหรือเลือกบิลอื่น</p>}</div>
          <label className="text-sm font-medium">ยอดรับชำระ<input name="amount" type="number" inputMode="decimal" aria-describedby="payment-amount-help" aria-invalid={Boolean(current && amount > current.outstanding)} disabled={pending||!current} min="0.01" max={current?.outstanding} step="0.01" value={amount} onChange={(event) => setAmount(Number(event.target.value))} required className={field}/>{current && <span id="payment-amount-help" className="mt-1.5 flex justify-between text-xs text-slate-500"><span>สูงสุด {current.outstanding.toLocaleString("th-TH")} บาท</span><button type="button" onClick={() => setAmount(current.outstanding)} className="font-medium text-teal-700">เต็มจำนวน</button></span>}</label>
          <label className="text-sm font-medium">วันและเวลารับชำระ<input name="paidAt" type="datetime-local" value={paidAt} onChange={(event) => setPaidAt(event.target.value)} required className={field}/></label>
          <label className="text-sm font-medium">วิธีชำระ<select name="method" value={method} onChange={(event) => setMethod(event.target.value)} className={field}><option value="cash">เงินสด</option><option value="transfer">โอนเงิน</option><option value="qr">QR Code</option></select></label>
          <label className="text-sm font-medium">เลขอ้างอิง <span className="font-normal text-slate-400">(ถ้ามี)</span><input name="reference" placeholder={method === "cash" ? "เช่น เลขที่สมุดรับเงิน" : "เช่น เลขรายการโอน"} className={field}/></label><label className="text-sm font-medium sm:col-span-2">แนบสลิปหรือหลักฐาน <span className="font-normal text-slate-400">(ไม่บังคับ · สูงสุด 5 MB)</span><span className="mt-1.5 flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-600"><Paperclip size={17} className="text-teal-600"/><input name="slip" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="min-h-0 w-full min-w-0 flex-1 border-0 bg-transparent p-0 text-xs"/></span></label>
        </div>
        {current && <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">สรุปบิลที่เลือก</p><ReceiptText size={18} className="text-teal-600"/></div><h3 className="mt-3 text-lg font-bold">{current.invoice_number}</h3><p className="mt-1 text-sm text-slate-600">ห้อง {current.room_number} · {current.tenant_name}</p><dl className="mt-5 space-y-3 text-sm"><div className="flex items-center justify-between"><dt className="flex items-center gap-2 text-slate-500"><CircleDollarSign size={15}/>ยอดบิล</dt><dd className="font-medium">{formatMoney(current.total_amount)}</dd></div><div className="flex items-center justify-between"><dt className="flex items-center gap-2 text-slate-500"><CalendarDays size={15}/>ครบกำหนด</dt><dd className="font-medium">{formatDate(current.due_date)}</dd></div><div className="flex items-center justify-between border-t border-slate-200 pt-3"><dt className="flex items-center gap-2 font-medium text-amber-800"><CreditCard size={15}/>ยอดคงเหลือ</dt><dd className="text-lg font-bold text-amber-800">{formatMoney(current.outstanding)}</dd></div></dl></aside>}
      </div>
      {!current&&!state.success&&<p className="mt-4 text-sm text-slate-500">เลือกใบแจ้งหนี้ก่อน เพื่อดูยอดและบันทึกรับเงิน</p>}
      {invalidAmount && amount > 0 && current && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">ยอดรับชำระต้องไม่เกิน {current.outstanding.toLocaleString("th-TH")} บาท</p>}
      <FormStatus message={state.error} />
      <FormStatus message={state.success} tone="success" />{state.paymentId&&<Link className="secondary-button mb-3" href={`/receipts/${state.paymentId}`}>เปิดใบเสร็จรับเงิน</Link>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5"><p className="text-xs text-slate-500">ระบบจะปิดบิลให้อัตโนมัติเมื่อชำระครบ</p><button disabled={pending || invalidAmount} className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white disabled:bg-teal-400"><BanknoteArrowDown size={17}/>{pending ? "กำลังบันทึก..." : `ยืนยันรับชำระ ${amount > 0 ? `${amount.toLocaleString("th-TH")} บาท` : ""}`}</button></div>
    </form>
  </section></>;
}