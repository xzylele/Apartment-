"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="th"><body><main className="grid min-h-dvh place-items-center bg-slate-50 px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
        <AlertTriangle aria-hidden="true" className="mx-auto text-rose-700" size={32} />
        <h1 className="mt-4 text-xl font-bold">ระบบไม่สามารถเปิดหน้านี้ได้</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">กรุณาลองใหม่ หากยังพบปัญหาให้ติดต่อผู้ดูแลระบบ</p>
        <button type="button" onClick={reset} className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 font-semibold text-white"><RefreshCw aria-hidden="true" size={17} />ลองเปิดอีกครั้ง</button>
      </section>
    </main></body></html>
  );
}
