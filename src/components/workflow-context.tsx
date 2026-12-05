import { workflowHref } from "@/lib/workflow";
import { ArrowLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
export function WorkflowContext({ month, roomId, step }: { month: string; roomId?: string; step: "meters" | "invoices" | "payments" }) {
  const steps = [["meters", "จดมิเตอร์", "meter-form"], ["invoices", "ตรวจยอดและออกบิล", "invoice-form"], ["payments", "รับชำระเงิน", "payment-form"]] as const;
  return <nav className="workflow-context" aria-label="ขั้นตอนงานประจำเดือน">
    <Link className="workflow-back" href={workflowHref("/monthly-workflow", { month })}><ArrowLeft size={16}/> งานประจำเดือน</Link>
    <ol>{steps.map(([path, label, anchor], index) => <li key={path}><Link aria-current={path === step ? "step" : undefined} href={workflowHref(`/${path}`, { month, roomId }, anchor)}><span className="step-number">{index + 1}</span>{label}</Link>{index < 2 && <ChevronRight size={14} className="step-chevron"/>}</li>)}</ol>
    <span className="workflow-month">{new Date(`${month}-01T00:00:00+07:00`).toLocaleDateString("th-TH", { month: "short", year: "numeric", timeZone: "Asia/Bangkok" })}</span>
  </nav>;
}
