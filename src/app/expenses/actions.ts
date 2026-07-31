"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ExpenseActionResult = { error?: string; success?: string };

export async function addExpense(_: ExpenseActionResult, formData: FormData): Promise<ExpenseActionResult> {
  const date = String(formData.get("date") ?? "");
  const category = String(formData.get("category") ?? "").trim();
  const amount = Number(formData.get("amount"));
  const description = String(formData.get("description") ?? "").trim();
  if (!date || !category || !Number.isFinite(amount) || amount <= 0) return { error: "กรอกข้อมูลให้ครบถ้วน" };
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบ" };
  const { data: p } = await s.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!p || !["owner", "staff"].includes(p.role)) return { error: "ไม่มีสิทธิ์ดำเนินการ" };
  const { error } = await s.from("expenses").insert({ expense_date: date, category, description, amount, recorded_by: user.id });
  if (error) return { error: "บันทึกรายจ่ายไม่สำเร็จ กรุณาลองใหม่" };
  revalidatePath("/expenses");
  return { success: "บันทึกรายจ่ายแล้ว" };
}

async function expenseManager() {
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  if (!user) return { s, role: null as string | null };
  const { data: p } = await s.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { s, role: p?.role ?? null };
}

export async function updateExpense(id: string, values: { date: string; category: string; description: string; amount: number }): Promise<ExpenseActionResult> {
  if (!values.date || !values.category || !Number.isFinite(values.amount) || values.amount <= 0) return { error: "กรุณาตรวจสอบวันที่ หมวดหมู่ และจำนวนเงิน" };
  const { s, role } = await expenseManager();
  if (!role || !["owner", "staff"].includes(role)) return { error: "ไม่มีสิทธิ์แก้ไขรายจ่าย" };
  const { error } = await s.from("expenses").update({ expense_date: values.date, category: values.category, description: values.description, amount: values.amount }).eq("id", id).is("deleted_at", null);
  if (error) return { error: "แก้ไขรายจ่ายไม่สำเร็จ กรุณาลองใหม่" };
  revalidatePath("/expenses"); revalidatePath("/reports");
  return { success: "แก้ไขรายจ่ายเรียบร้อยแล้ว" };
}

export async function archiveExpense(id: string): Promise<ExpenseActionResult> {
  const { s, role } = await expenseManager();
  if (role !== "owner") return { error: "เฉพาะเจ้าของเท่านั้นที่ปิดใช้งานรายจ่ายได้" };
  const { error } = await s.from("expenses").update({ deleted_at: new Date().toISOString() }).eq("id", id).is("deleted_at", null);
  if (error) return { error: "ปิดใช้งานรายจ่ายไม่สำเร็จ กรุณาลองใหม่" };
  revalidatePath("/expenses"); revalidatePath("/reports");
  return { success: "ปิดใช้งานรายจ่ายแล้ว" };
}
