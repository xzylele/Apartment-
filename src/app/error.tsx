"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-[70dvh] place-items-center px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-700"><AlertTriangle aria-hidden="true" size={24} /></span>
        <h1 className="mt-4 text-xl font-bold">เกิดข้อผิดพลาดระหว่างโหลดข้อมูล</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">ข้อมูลของคุณยังไม่ถูกเปลี่ยนแปลง กรุณาลองโหลดส่วนนี้ใหม่อีกครั้ง</p>
        <button type="button" onClick={reset} className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 font-semibold text-white sm:w-auto"><RefreshCw aria-hidden="true" size={17} />ลองใหม่</button>
        {error.digest && <p className="mt-4 text-xs text-slate-400">รหัสอ้างอิง: {error.digest}</p>}
      </section>
    </main>
  );
}
