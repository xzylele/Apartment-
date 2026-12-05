"use client";
import { FormStatus } from "@/components/form-status";
import { usePreserveFormValues } from "@/lib/use-preserve-form-values";
import { Send } from "lucide-react";
import { useActionState } from "react";
import { reportIssue, type TenantRequestState } from "./actions";
export function IssueForm() {
  const [state,action,pending]=useActionState<TenantRequestState,FormData>(reportIssue,{});
  const { attach: preserveRef, capture: preserveCapture } = usePreserveFormValues(state);
  return <form ref={preserveRef} onSubmit={preserveCapture} action={action} className="mt-4 space-y-4"><label className="block text-sm font-medium">ปัญหาที่พบ<input name="title" required placeholder="เช่น แอร์ไม่เย็น หรือน้ำรั่ว" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3"/></label><label className="block text-sm font-medium">รายละเอียดเพิ่มเติม <span className="font-normal text-slate-500">(ถ้ามี)</span><textarea name="description" placeholder="บริเวณที่พบปัญหา และช่วงเวลาที่สะดวกให้เข้าซ่อม" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3" rows={3}/></label><FormStatus message={state.error}/><FormStatus message={state.success} tone="success"/><button disabled={pending} type="submit" className="primary-button"><Send size={16}/>{pending?"กำลังส่ง...":"ส่งแจ้งซ่อม"}</button></form>;
}
