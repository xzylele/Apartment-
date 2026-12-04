import { Building2, CalendarCheck2, ReceiptText, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthLayout({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <main className="auth-layout"><aside className="auth-brand-panel"><Link href="/login" className="flex items-center gap-3 font-semibold"><span className="brand-symbol"><Building2 size={24}/></span>Home Apartment</Link><div className="auth-intro"><p className="auth-eyebrow">HOME APARTMENT MANAGER</p><h2>ทุกเรื่องของอพาร์ตเมนต์<br/>อยู่ในที่เดียว</h2><p>ดูห้องพัก จัดการรอบเดือน และติดตามเรื่องสำคัญของคุณ</p><div className="auth-capabilities"><span><Users size={19}/>ห้องพักและผู้เช่า</span><span><CalendarCheck2 size={19}/>งานประจำเดือน</span><span><ReceiptText size={19}/>บิลและการชำระเงิน</span></div></div><p className="text-sm opacity-65">สำหรับเจ้าของ พนักงาน และผู้เช่า</p></aside><section className="auth-form-panel"><div className="auth-form-content"><Link href="/login" className="auth-mobile-brand"><Building2 size={23}/> Home Apartment</Link><div className="mb-8"><h1>{title}</h1><p>{description}</p></div>{children}</div></section></main>;
}
