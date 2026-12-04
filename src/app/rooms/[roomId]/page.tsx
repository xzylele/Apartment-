import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { bangkokMonth, workflowHref } from "@/lib/workflow";
import { Building2, FilePlus2, Gauge, ReceiptText, Wallet, Wrench } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RoomActions } from "../room-actions";

type Lease = { id: string; start_date: string; end_date: string; rent_amount: number; deposit_amount: number; profiles: { full_name: string; phone: string | null } | null };
const money = (value: number) => `฿${Number(value).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const date = (value: string) => new Date(`${value}T00:00:00+07:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
const invoiceLabels: Record<string, string> = { draft: "ฉบับร่าง", issued: "รอชำระ", overdue: "เกินกำหนด", paid: "ชำระแล้ว", void: "ยกเลิก" };
const jobLabels: Record<string, string> = { open: "รอดำเนินการ", in_progress: "กำลังซ่อม", completed: "เสร็จแล้ว", cancelled: "ยกเลิก" };

export default async function RoomDetailPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["owner", "staff"].includes(profile.role)) redirect("/my-account");
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(roomId)) notFound();
  const [roomResult, leaseResult, invoiceResult, meterResult, jobsResult] = await Promise.all([
    supabase.from("rooms").select("id,room_number,floor,room_type,size_sqm,monthly_rent,deposit,water_rate,electric_rate,status").eq("id", roomId).is("deleted_at", null).maybeSingle(),
    supabase.from("leases").select("id,start_date,end_date,rent_amount,deposit_amount,profiles!leases_tenant_id_fkey(full_name,phone)").eq("room_id", roomId).eq("active", true).order("start_date", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("invoices").select("id,invoice_number,billing_month,due_date,total_amount,status").eq("room_id", roomId).order("billing_month", { ascending: false }),
    supabase.from("meter_readings").select("id,reading_month,water_previous,water_current,electric_previous,electric_current").eq("room_id", roomId).order("reading_month", { ascending: false }).limit(6),
    supabase.from("maintenance_requests").select("id,title,status,scheduled_date").eq("room_id", roomId).order("created_at", { ascending: false }).limit(10),
  ]);
  if (roomResult.error) throw new Error("โหลดรายละเอียดห้องไม่สำเร็จ กรุณาลองใหม่");
  const room = roomResult.data;
  if (!room) notFound();
  const lease = leaseResult.data as unknown as Lease | null;
  const invoices = invoiceResult.data ?? [];
  const paymentsResult = invoices.length ? await supabase.from("payments").select("id,invoice_id,amount").in("invoice_id", invoices.map(invoice => invoice.id)) : { data: [], error: null };
  const paid = new Map<string, number>();
  (paymentsResult.data ?? []).forEach(payment => paid.set(payment.invoice_id, (paid.get(payment.invoice_id) ?? 0) + Number(payment.amount)));
  const openInvoices = invoices.filter(invoice => ["issued", "overdue"].includes(invoice.status));
  const balance = openInvoices.reduce((sum, invoice) => sum + Math.max(0, Number(invoice.total_amount) - (paid.get(invoice.id) ?? 0)), 0);
  const financeError = invoiceResult.error || paymentsResult.error;
  const context = { roomId, month: bangkokMonth() };
  const labels: Record<string, string> = { vacant: "ห้องว่าง", occupied: "มีผู้เช่า", maintenance: "ซ่อมบำรุง" };
  return <main><PageHeader title={`ห้อง ${room.room_number}`} description={`ชั้น ${room.floor} · ${room.room_type}${room.size_sqm ? ` · ${room.size_sqm} ตร.ม.` : ""}`} icon={Building2} backHref="/rooms" actions={<RoomActions room={room} canArchive={profile.role === "owner"}/>}/>
    <section>
      <div className="room-summary-actions"><Link href={workflowHref("/meters", context, "meter-form")} className="primary-button"><Gauge size={17}/>จดมิเตอร์</Link><Link href={workflowHref("/invoices", context, "invoice-form")} className="secondary-button"><ReceiptText size={17}/>ดูบิล / ออกบิล</Link><Link href={workflowHref("/payments", { roomId }, "payment-form")} className="secondary-button"><Wallet size={17}/>รับชำระเงิน</Link><Link href={workflowHref("/maintenance", { roomId }, "maintenance-form")} className="secondary-button"><Wrench size={17}/>แจ้งซ่อม</Link></div>
      <div className="dashboard-metrics mb-6"><div className="dashboard-metric"><p className="metric-heading">สถานะห้อง</p><p className="metric-value">{labels[room.status] ?? room.status}</p><p>ห้อง {room.room_number} · ชั้น {room.floor}</p></div><div className="dashboard-metric"><p className="metric-heading">ค่าเช่าต่อเดือน</p><p className="metric-value">{money(lease?.rent_amount ?? room.monthly_rent)}</p><p>{lease ? "ตามสัญญาที่ใช้งาน" : "อัตราค่าเช่าห้อง"}</p></div><div className="dashboard-metric"><p className="metric-heading">ยอดค้างชำระ</p><p className="metric-value text-amber-800">{financeError ? "—" : money(balance)}</p><p>{financeError ? "ข้อมูลการเงินยังไม่ครบ" : `${openInvoices.length} บิลที่รอชำระ`}</p></div><div className="dashboard-metric"><p className="metric-heading">อัตราค่าน้ำ / ค่าไฟ</p><p className="metric-value">{room.water_rate} / {room.electric_rate}</p><p>บาทต่อหน่วย</p></div></div>
      <div className="room-detail-grid"><div className="space-y-5">
        <section className="room-detail-card"><div className="section-heading"><h2>ผู้เช่าและสัญญาปัจจุบัน</h2><Link href="/leases">จัดการสัญญา</Link></div>{leaseResult.error ? <p role="alert" className="text-sm text-rose-700">โหลดสัญญาไม่สำเร็จ</p> : lease ? <><h3 className="text-xl font-semibold">{lease.profiles?.full_name ?? "ไม่ระบุชื่อ"}</h3><p className="mt-1 text-sm text-slate-500">{lease.profiles?.phone || "ยังไม่ระบุเบอร์โทร"}</p><dl className="mt-4"><div className="detail-row"><dt>ระยะสัญญา</dt><dd>{date(lease.start_date)} – {date(lease.end_date)}</dd></div><div className="detail-row"><dt>เงินประกันตามสัญญา</dt><dd>{money(lease.deposit_amount)}</dd></div></dl></> : <div><p className="text-sm text-slate-500">ยังไม่มีสัญญาที่ใช้งานสำหรับห้องนี้</p>{room.status === "vacant" && <Link className="secondary-button mt-4" href={workflowHref("/leases", { roomId }, "lease-form")}><FilePlus2 size={17}/>ทำสัญญาเช่า</Link>}</div>}</section>
        <section className="room-detail-card"><div className="section-heading"><div><h2>ใบแจ้งหนี้ของห้องนี้</h2><p>แสดงล่าสุด 12 รายการ</p></div><Link href={workflowHref("/invoices", { roomId })}>ดูทั้งหมด</Link></div>{financeError ? <p role="alert" className="text-sm text-rose-700">โหลดข้อมูลบิลหรือยอดรับชำระไม่สำเร็จ</p> : invoices.length ? invoices.slice(0, 12).map(invoice => <Link href={`/invoices/${invoice.id}`} className="detail-row" key={invoice.id}><div><b>{invoice.invoice_number}</b><small>ครบกำหนด {date(invoice.due_date)}</small></div><div className="text-right"><b>{money(invoice.total_amount)}</b><small>{invoiceLabels[invoice.status] ?? invoice.status}</small></div></Link>) : <p className="empty-message">ยังไม่มีใบแจ้งหนี้</p>}</section>
      </div><div className="space-y-5">
        <section className="room-detail-card"><h2>มิเตอร์ย้อนหลัง</h2>{meterResult.error ? <p role="alert" className="text-sm text-rose-700">โหลดประวัติมิเตอร์ไม่สำเร็จ</p> : meterResult.data?.length ? meterResult.data.map(reading => <div className="detail-row" key={reading.id}><div><b>{new Date(`${reading.reading_month}T00:00:00+07:00`).toLocaleDateString("th-TH", { month: "short", year: "numeric", timeZone: "Asia/Bangkok" })}</b><small>น้ำ {reading.water_current} · ไฟ {reading.electric_current}</small></div><div className="text-right"><p>น้ำ {Number(reading.water_current) - Number(reading.water_previous)} หน่วย</p><p>ไฟ {Number(reading.electric_current) - Number(reading.electric_previous)} หน่วย</p></div></div>) : <p className="empty-message">ยังไม่มีประวัติมิเตอร์</p>}</section>
        <section className="room-detail-card"><h2>งานซ่อมล่าสุด</h2>{jobsResult.error ? <p role="alert" className="text-sm text-rose-700">โหลดงานซ่อมไม่สำเร็จ</p> : jobsResult.data?.length ? jobsResult.data.map(job => <div className="detail-row" key={job.id}><div><b>{job.title}</b>{job.scheduled_date && <small>นัด {date(job.scheduled_date)}</small>}</div><span className="status-badge" data-tone={job.status === "completed" ? "success" : job.status === "cancelled" ? undefined : "warning"}>{jobLabels[job.status] ?? job.status}</span></div>) : <p className="empty-message">ยังไม่มีงานซ่อม</p>}</section>
      </div></div>
    </section>
  </main>;
}
