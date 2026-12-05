import { EmptyState } from "@/components/empty-state";
import { FormLink } from "@/components/form-link";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { Wallet as HeaderIcon, Wallet } from "lucide-react";
import { redirect } from "next/navigation";
import { ExpenseActions } from "./expense-actions";
import { ExpenseFilter } from "./expense-filter";
import { ExpenseForm } from "./expense-form";
import { formatMoney } from "@/lib/format";

export default async function ExpensesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["owner", "staff"].includes(profile.role)) redirect("/dashboard");
  const { data } = await supabase.from("expenses").select("id,expense_date,category,description,amount").is("deleted_at", null).order("expense_date", { ascending: false });
  const expenses = data ?? [];
  return <main className="min-h-screen bg-slate-50"><PageHeader title="รายจ่าย" description="บันทึกค่าใช้จ่ายและตรวจสอบรายการย้อนหลัง" icon={HeaderIcon} actions={<FormLink target="expense-form">บันทึกรายจ่าย</FormLink>}/><section className="mx-auto max-w-6xl p-5"><div id="expense-form" className="scroll-mt-24"><ExpenseForm/></div><section className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm"><ExpenseFilter/>{expenses.length ? <><div className="grid gap-3 p-4 sm:hidden">{expenses.map((expense) => <article key={expense.id} data-expense={`${expense.category} ${expense.description ?? ""}`.toLowerCase()} data-date={expense.expense_date} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{expense.category}</p><p className="mt-1 text-xs text-slate-500">{expense.expense_date}</p></div><p className="text-lg font-bold text-rose-700">{formatMoney(Number(expense.amount))}</p></div><p className="mt-3 text-sm leading-6 text-slate-600">{expense.description || "ไม่มีรายละเอียด"}</p><div className="mt-3 flex justify-end border-t border-slate-100 pt-2"><ExpenseActions expense={expense} canArchive={profile.role === "owner"}/></div></article>)}</div><div className="hidden overflow-x-auto sm:block"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-3">วันที่</th><th className="p-3">หมวดหมู่</th><th className="p-3">รายละเอียด</th><th className="p-3">จำนวนเงิน</th><th className="p-3"></th></tr></thead><tbody>{expenses.map((expense) => <tr key={expense.id} data-expense={`${expense.category} ${expense.description ?? ""}`.toLowerCase()} data-date={expense.expense_date} className="border-t"><td className="p-3">{expense.expense_date}</td><td className="p-3">{expense.category}</td><td className="p-3">{expense.description || "-"}</td><td className="p-3">{formatMoney(Number(expense.amount))}</td><td className="p-3"><ExpenseActions expense={expense} canArchive={profile.role === "owner"}/></td></tr>)}</tbody></table></div></> : <EmptyState icon={Wallet} title="ยังไม่มีรายการรายจ่าย" description="เริ่มบันทึกรายจ่ายรายการแรกเพื่อให้รายงานการเงินครบถ้วน" actionLabel="บันทึกรายจ่ายแรก" actionHref="#expense-form"/>}</section></section></main>;
}
