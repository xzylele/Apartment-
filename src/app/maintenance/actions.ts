"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export type MaintenanceState = { error?: string; success?: string };
export async function createMaintenance(_: MaintenanceState, formData: FormData): Promise<MaintenanceState> { const roomId = String(formData.get("roomId") ?? ""); const title = String(formData.get("title") ?? "").trim(); const description = String(formData.get("description") ?? "").trim(); const priority = Number(formData.get("priority") ?? 2); const scheduledDate = String(formData.get("scheduledDate") ?? ""); if (!roomId || !title || !scheduledDate || ![1, 2, 3].includes(priority)) return { error: "กรุณาเลือกห้อง หัวข้อ และระดับความเร่งด่วน" }; const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) return { error: "กรุณาเข้าสู่ระบบอีกครั้ง" }; const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(); if (!p || !["owner", "staff"].includes(p.role)) return { error: "คุณไม่มีสิทธิ์แจ้งซ่อม" }; const { error } = await supabase.from("maintenance_requests").insert({ room_id: roomId, reported_by: user.id, title, description, priority, scheduled_date: scheduledDate }); if (error) return { error: "ไม่สามารถสร้างรายการแจ้งซ่อมได้" }; revalidatePath("/maintenance"); return { success: "บันทึกงานแจ้งซ่อมแล้ว" }; }
export async function completeMaintenance(id: string) { const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(); if (!p || !["owner", "staff"].includes(p.role)) return; await supabase.from("maintenance_requests").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", id); revalidatePath("/maintenance"); }

export async function updateMaintenance(id: string, values: { title: string; description: string; priority: number; status: string; scheduledDate: string }): Promise<{ error?: string; success?: string }> {
  if (!values.title || !values.scheduledDate || ![1, 2, 3].includes(values.priority) || !["open", "in_progress", "completed", "cancelled"].includes(values.status)) return { error: "กรุณาตรวจสอบข้อมูลงานซ่อม" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบอีกครั้ง" };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["owner", "staff"].includes(profile.role)) return { error: "ไม่มีสิทธิ์แก้ไขงานซ่อม" };
  const { error } = await supabase.from("maintenance_requests").update({ title: values.title, description: values.description, priority: values.priority, status: values.status, scheduled_date: values.scheduledDate, completed_at: values.status === "completed" ? new Date().toISOString() : null }).eq("id", id);
  if (error) return { error: "แก้ไขงานซ่อมไม่สำเร็จ กรุณาลองใหม่" };
  revalidatePath("/maintenance"); revalidatePath("/dashboard");
  return { success: "บันทึกการแก้ไขงานซ่อมแล้ว" };
}
