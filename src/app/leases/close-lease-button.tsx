"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { closeLease } from "./actions";
import { useFeedback } from "@/components/feedback-provider";

export function CloseLeaseButton({ leaseId, roomNumber }: { leaseId: string; roomNumber: string }) {
  const [pending, startTransition] = useTransition();
  const feedback = useFeedback();
  const close = async () => {
    const accepted = await feedback.confirm({ title: "ปิดสัญญาและย้ายออก?", description: `ห้อง ${roomNumber} จะถูกเปลี่ยนเป็นห้องว่าง และการทำรายการนี้ควรทำหลังตรวจสอบยอดค้างแล้ว`, confirmLabel: "ยืนยันย้ายออก", destructive: true });
    if (!accepted) return;
    startTransition(async () => { const result = await closeLease(leaseId); feedback.toast(result.error ?? result.success ?? "ดำเนินการแล้ว", result.error ? "error" : "success"); });
  };
  return <button type="button" disabled={pending} onClick={close} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs text-rose-700 hover:bg-rose-50 disabled:opacity-50"><LogOut size={14}/>{pending ? "กำลังปิด..." : "ย้ายออก"}</button>;
}
