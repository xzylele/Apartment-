"use client";

import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { useEffect, useRef } from "react";
import { useFeedback } from "@/components/feedback-provider";

type StatusTone = "error" | "success" | "info";
const styles: Record<StatusTone, string> = { error: "border-rose-200 bg-rose-50 text-rose-800", success: "border-teal-200 bg-teal-50 text-teal-800", info: "border-blue-200 bg-blue-50 text-blue-800" };
const icons = { error: AlertCircle, success: CheckCircle2, info: Info };

export function FormStatus({ message, tone = "error", className = "", toast = true }: { message?: string | null; tone?: StatusTone; className?: string; toast?: boolean }) {
  const feedback = useFeedback();
  const announced = useRef<string | null>(null);
  useEffect(() => { if (message && toast && announced.current !== message) { announced.current = message; feedback.toast(message, tone); } }, [message, tone, toast, feedback]);
  if (!message) return null;
  const Icon = icons[tone];
  return <div role={tone === "error" ? "alert" : "status"} aria-live={tone === "error" ? "assertive" : "polite"} className={`my-3 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-6 ${styles[tone]} ${className}`}><Icon aria-hidden="true" className="mt-0.5 shrink-0" size={18}/><p className="min-w-0">{message}</p></div>;
}
