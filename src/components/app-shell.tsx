"use client";

import { ArrowUpRight, BarChart3, BellRing, Building2, CalendarCheck2, ChevronRight, Droplets, FileClock, FileText, Gauge, LayoutDashboard, Megaphone, Menu, ReceiptText, Search, Settings, Users, Wallet, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Dialog } from "./dialog";

type Role = "owner" | "staff" | "tenant" | null;
type NavItem = { href: string; label: string; icon: LucideIcon; ownerOnly?: boolean };
const groups: { label: string; items: NavItem[] }[] = [
  { label: "พื้นที่ทำงาน", items: [
    { href: "/dashboard", label: "ภาพรวม", icon: LayoutDashboard },
    { href: "/monthly-workflow", label: "งานประจำเดือน", icon: CalendarCheck2 },
  ] },
  { label: "ห้องพักและผู้เช่า", items: [
    { href: "/rooms", label: "ห้องพัก", icon: Building2 },
    { href: "/tenants", label: "ผู้เช่า", icon: Users, ownerOnly: true },
    { href: "/leases", label: "สัญญาเช่า", icon: FileText },
    { href: "/maintenance", label: "แจ้งซ่อม", icon: Wrench },
  ] },
  { label: "มิเตอร์และการเงิน", items: [
    { href: "/meters", label: "จดมิเตอร์", icon: Gauge },
    { href: "/invoices", label: "ใบแจ้งหนี้", icon: ReceiptText },
    { href: "/payments", label: "รับชำระเงิน", icon: Wallet },
    { href: "/expenses", label: "รายจ่าย", icon: Wallet },
    { href: "/utilities", label: "ต้นทุนค่าน้ำ–ค่าไฟ", icon: Droplets, ownerOnly: true },
    { href: "/reports", label: "รายงาน", icon: BarChart3, ownerOnly: true },
  ] },
  { label: "การสื่อสารและระบบ", items: [
    { href: "/announcements", label: "ประกาศ", icon: Megaphone },
    { href: "/alerts", label: "การแจ้งเตือน", icon: BellRing },
    { href: "/audit-logs", label: "ประวัติการทำรายการ", icon: FileClock, ownerOnly: true },
    { href: "/settings", label: "ตั้งค่าระบบ", icon: Settings, ownerOnly: true },
  ] },
];

export function AppShell({ children, role }: { children: ReactNode; role: Role }) {
  const pathname = usePathname();
  const publicPage = ["/", "/login", "/forgot-password", "/reset-password", "/auth/callback"].includes(pathname);
  if (publicPage || !role || role === "tenant") return <>{children}</>;
  return <WorkspaceShell key={pathname} pathname={pathname} role={role}>{children}</WorkspaceShell>;
}

function WorkspaceShell({ children, pathname, role }: { children: ReactNode; pathname: string; role: "owner" | "staff" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const visibleGroups = groups.map(group => ({ ...group, items: group.items.filter(item => !item.ownerOnly || role === "owner") }));
  const items = visibleGroups.flatMap(group => group.items);
  const results = items.filter(item => item.label.includes(query.trim()));
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const current = items.find(item => active(item.href));
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setMenuOpen(false); setSearchOpen(value => !value); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const navigation = <nav aria-label="เมนูหลัก" className="workspace-navigation">{visibleGroups.map(group => <div className="nav-group" key={group.label}><p>{group.label}</p>{group.items.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className="nav-link" onClick={()=>setMenuOpen(false)}><Icon size={19}/><span>{label}</span>{active(href) && <ChevronRight size={15}/>}</Link>)}</div>)}</nav>;
  const quick = items.filter(item => ["/dashboard", "/monthly-workflow", "/rooms", "/payments"].includes(item.href));
  return <div className="owner-app workspace-app">
    <a href="#workspace-content" className="skip-link">ข้ามไปยังเนื้อหา</a>
    <aside className="owner-sidebar workspace-sidebar">
      <Link href="/dashboard" className="workspace-brand"><span className="brand-symbol"><Building2 size={24}/></span><span><b>Home Apartment</b><small>จัดการอพาร์ตเมนต์</small></span></Link>
      <button type="button" className="navigation-search" onClick={() => setSearchOpen(true)}><Search size={17}/><span>ค้นหาเมนู</span><kbd>Ctrl K</kbd></button>
      <div className="sidebar-scroll">{navigation}</div>
      <Link href="/monthly-workflow" className="sidebar-workflow"><CalendarCheck2 size={20}/><span><b>จัดการรอบเดือน</b><small>มิเตอร์ · บิล · รับชำระ</small></span><ArrowUpRight size={17}/></Link>
      <div className="sidebar-account"><span>{role === "owner" ? "จ" : "พ"}</span><div><b>{role === "owner" ? "เจ้าของอพาร์ตเมนต์" : "พนักงาน"}</b><small>Home Apartment Manager</small></div></div>
    </aside>
    <header className="owner-mobile-header workspace-mobile-header"><button type="button" aria-label="เปิดเมนู" aria-expanded={menuOpen} className="icon-button" onClick={() => setMenuOpen(true)}><Menu size={21}/></button><Link href="/dashboard" className="mobile-brand"><Building2 size={20}/><span>Home Apartment<small>{current?.label ?? "พื้นที่ทำงาน"}</small></span></Link><button type="button" aria-label="ค้นหาเมนู" className="icon-button" onClick={() => setSearchOpen(true)}><Search size={20}/></button></header>
    <div id="workspace-content" className="workspace-content" tabIndex={-1}>{children}</div>
    <nav aria-label="เมนูด่วน" className="owner-bottom-nav workspace-bottom-nav">{quick.map(({ href, label, icon: Icon }) => <Link href={href} key={href} aria-current={active(href) ? "page" : undefined}><Icon size={21}/><span>{label === "งานประจำเดือน" ? "รอบเดือน" : label === "รับชำระเงิน" ? "รับเงิน" : label}</span></Link>)}<button type="button" onClick={() => setMenuOpen(true)} aria-label="เปิดเมนูทั้งหมด"><Menu size={21}/><span>เพิ่มเติม</span></button></nav>
    <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title="เมนูทั้งหมด" className="navigation-dialog">{navigation}</Dialog>
    <Dialog open={searchOpen} onClose={() => setSearchOpen(false)} title="ไปยังเมนู"><div className="command-search"><Search size={19}/><input autoFocus aria-label="ค้นหาเมนู" placeholder="เช่น ห้องพัก รับชำระ แจ้งซ่อม" value={query} onChange={event => setQuery(event.target.value)}/></div><div className="command-results">{results.length ? results.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setSearchOpen(false)}><Icon size={20}/><span>{label}</span><ChevronRight size={16}/></Link>) : <p className="empty-message" role="status">ไม่พบเมนู ลองใช้คำค้นอื่น</p>}</div><p className="command-hint">กด Tab เพื่อเลือกเมนู · Enter เพื่อเปิด · Esc เพื่อปิด</p></Dialog>
  </div>;
}
