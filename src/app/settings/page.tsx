import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { Settings as HeaderIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { LineAdminPanel } from "./line-admin-panel";
import { NotificationHistoryPanel } from "./notification-history-panel";
import { SettingsForm } from "./settings-form";
const fallback = { apartment_name: "Apartment", address: null, phone: null, default_water_rate: 0, default_electric_rate: 0, default_due_day: 5 };
export default async function Page() { const s = await createClient(); const { data: { user } } = await s.auth.getUser(); if (!user) redirect("/login"); const [{ data: p }, { data }] = await Promise.all([s.from("profiles").select("role").eq("id", user.id).maybeSingle(), s.from("app_settings").select("apartment_name,address,phone,default_water_rate,default_electric_rate,default_due_day,line_admin_user_id").eq("id", true).maybeSingle()]); if (!p || !["owner", "staff"].includes(p.role)) redirect("/dashboard"); return <main className="min-h-screen bg-slate-50"><PageHeader title="ตั้งค่าระบบ" description="ข้อมูลอพาร์ตเมนต์ อัตราค่าใช้จ่าย และการแจ้งเตือน" icon={HeaderIcon}/><section className="mx-auto max-w-4xl p-5"><SettingsForm settings={data ?? fallback} canEdit={p.role === "owner"} /><LineAdminPanel /><NotificationHistoryPanel /></section></main> }
