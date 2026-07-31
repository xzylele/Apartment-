"use client";

import { useTransition } from "react";
import { Ban } from "lucide-react";
import { cancelInvoice } from "./actions";
import { useFeedback } from "@/components/feedback-provider";

export function CancelInvoiceButton({ invoiceId, invoiceNumber }: { invoiceId: string; invoiceNumber: string }) {
  const [pending, startTransition] = useTransition();
  const feedback = useFeedback();
  const cancel = async () => {
    const accepted = await feedback.confirm({ title: "ยกเลิกใบแจ้งหนี้?", description: `ใบแจ้งหนี้ ${invoiceNumber} จะไม่สามารถรับชำระได้หลังยกเลิก`, confirmLabel: "ยกเลิกบิล", destructive: true });
    if (!accepted) return;
    startTransition(async () => { const result = await cancelInvoice(invoiceId); feedback.toast(result.error ?? result.success ?? "ดำเนินการแล้ว", result.error ? "error" : "success"); });
  };
  return <button type="button" disabled={pending} onClick={cancel} className="inline-flex items-center gap-1 text-xs text-rose-700 disabled:opacity-50"><Ban size={14}/>{pending ? "กำลังยกเลิก..." : "ยกเลิก"}</button>;
}
