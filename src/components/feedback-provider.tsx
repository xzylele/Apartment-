"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

type ToastTone = "success" | "error" | "info";
type ConfirmOptions = { title: string; description: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean };
type ToastItem = { id: number; message: string; tone: ToastTone };
type FeedbackContextValue = { toast: (message: string, tone?: ToastTone) => void; confirm: (options: ConfirmOptions) => Promise<boolean> };

const FeedbackContext = createContext<FeedbackContextValue | null>(null);
const toastStyle: Record<ToastTone, string> = { success: "border-teal-200 bg-white text-teal-900", error: "border-rose-200 bg-white text-rose-900", info: "border-blue-200 bg-white text-blue-900" };
const toastIcon = { success: CheckCircle2, error: AlertCircle, info: Info };

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const confirmButton = useRef<HTMLButtonElement | null>(null);
  const nextId = useRef(0);

  const toast = useCallback((message: string, tone: ToastTone = "success") => {
    const id = ++nextId.current;
    setToasts((items) => [...items.slice(-2), { id, message, tone }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 4500);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    setDialog(options);
    return new Promise<boolean>((resolve) => { resolver.current = resolve; });
  }, []);

  const closeDialog = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setDialog(null);
    window.setTimeout(() => lastFocus.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (!dialog) return;
    confirmButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") closeDialog(false); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [dialog, closeDialog]);

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return <FeedbackContext.Provider value={value}>
    {children}
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-[120] flex flex-col items-end gap-2 sm:left-auto sm:w-96">
      {toasts.map((item) => { const Icon = toastIcon[item.tone]; return <div key={item.id} role={item.tone === "error" ? "alert" : "status"} className={`pointer-events-auto flex w-full items-start gap-3 rounded-2xl border p-4 shadow-xl shadow-slate-900/10 ${toastStyle[item.tone]}`}><Icon className="mt-0.5 shrink-0" size={19}/><p className="min-w-0 flex-1 text-sm leading-6">{item.message}</p><button type="button" onClick={() => setToasts((items) => items.filter((toastItem) => toastItem.id !== item.id))} aria-label="ปิดข้อความ" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"><X size={16}/></button></div>; })}
    </div>
    {dialog && <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={() => closeDialog(false)}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description" onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${dialog.destructive ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}><AlertCircle size={22}/></span>
        <h2 id="confirm-title" className="mt-4 text-lg font-bold">{dialog.title}</h2>
        <p id="confirm-description" className="mt-2 text-sm leading-6 text-slate-600">{dialog.description}</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={() => closeDialog(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">{dialog.cancelLabel ?? "ยกเลิก"}</button><button ref={confirmButton} type="button" onClick={() => closeDialog(true)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${dialog.destructive ? "bg-rose-600 hover:bg-rose-700" : "bg-teal-600 hover:bg-teal-700"}`}>{dialog.confirmLabel ?? "ยืนยัน"}</button></div>
      </section>
    </div>}
  </FeedbackContext.Provider>;
}

export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error("useFeedback must be used inside FeedbackProvider");
  return value;
}
