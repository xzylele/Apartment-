import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Column = [key: string, header: string];

const columns: Record<string, Column[]> = {
  invoices: [["invoice_number", "เลขที่บิล"], ["room_number", "ห้อง"], ["billing_month", "รอบบิล"], ["due_date", "ครบกำหนด"], ["total_amount", "ยอดรวม (บาท)"], ["status", "สถานะ"]],
  payments: [["paid_at", "วันเวลาที่ชำระ (เวลาไทย)"], ["invoice_number", "เลขที่บิล"], ["room_number", "ห้อง"], ["amount", "จำนวนเงิน (บาท)"], ["method", "วิธีชำระ"], ["reference", "เลขอ้างอิง"]],
  expenses: [["expense_date", "วันที่"], ["category", "หมวดหมู่"], ["description", "รายละเอียด"], ["amount", "จำนวนเงิน (บาท)"]],
};

const invoiceStatus: Record<string, string> = { draft: "ฉบับร่าง", issued: "รอชำระ", overdue: "เกินกำหนด", paid: "ชำระแล้ว", void: "ยกเลิก" };
const paymentMethod: Record<string, string> = { cash: "เงินสด", transfer: "โอนเงิน", qr: "QR Code" };
// paid_at is a UTC timestamp; write it as Bangkok wall time "2026-12-05 17:28", which spreadsheets read as a date.
const bangkokDateTime = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

// Always writes the header row, so an export with no data still opens as a labelled, empty table.
function csv(cols: Column[], rows: Record<string, unknown>[]) {
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [cols.map(([, header]) => escape(header)).join(","), ...rows.map((row) => cols.map(([key]) => escape(row[key])).join(","))].join("\n");
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["owner", "staff"].includes(profile.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  let rows: Record<string, unknown>[] = [];
  if (type === "invoices") { const { data = [] } = await supabase.from("invoices").select("invoice_number,billing_month,due_date,total_amount,status,rooms(room_number)").order("billing_month", { ascending: false }); rows = (data ?? []).map((item: any) => ({ invoice_number: item.invoice_number, room_number: item.rooms?.room_number, billing_month: item.billing_month, due_date: item.due_date, total_amount: item.total_amount, status: invoiceStatus[item.status] ?? item.status })); }
  else if (type === "payments") { const { data = [] } = await supabase.from("payments").select("paid_at,amount,method,reference,invoices(invoice_number,rooms(room_number))").order("paid_at", { ascending: false }); rows = (data ?? []).map((item: any) => ({ paid_at: item.paid_at ? bangkokDateTime.format(new Date(item.paid_at)) : "", invoice_number: item.invoices?.invoice_number, room_number: item.invoices?.rooms?.room_number, amount: item.amount, method: paymentMethod[item.method] ?? item.method, reference: item.reference })); }
  else if (type === "expenses") { const { data = [] } = await supabase.from("expenses").select("expense_date,category,description,amount").order("expense_date", { ascending: false }); rows = data ?? []; }
  else return NextResponse.json({ error: "Unknown export type" }, { status: 400 });
  return new NextResponse(`\uFEFF${csv(columns[type], rows)}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
