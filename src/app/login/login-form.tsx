"use client";

import { FormStatus } from "@/components/form-status";
import { usePreserveFormValues } from "@/lib/use-preserve-form-values";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useActionState, useState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [showPassword,setShowPassword]=useState(false);
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});const { attach: preserveRef, capture: preserveCapture } = usePreserveFormValues(state);
  return <form ref={preserveRef} onSubmit={preserveCapture} action={formAction} className="space-y-4"><label className="block text-sm font-medium">อีเมล<input name="email" type="email" autoComplete="email" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="name@example.com" /></label><label className="block text-sm font-medium">รหัสผ่าน<span className="relative mt-1 block"><input name="password" type={showPassword?"text":"password"} autoComplete="current-password" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="กรอกรหัสผ่าน" style={{paddingRight:"3rem",marginTop:0}} /><button type="button" aria-label={showPassword?"ซ่อนรหัสผ่าน":"แสดงรหัสผ่าน"} aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)} className="icon-button absolute right-1 top-0.5">{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label><a href="/forgot-password" className="block text-right text-sm text-teal-700">ลืมรหัสผ่าน?</a><FormStatus message={state.error} /><button disabled={pending} type="submit" className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:bg-teal-400"><LockKeyhole size={16}/>{pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}</button></form>;
}
