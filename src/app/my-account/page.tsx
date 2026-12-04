import { logout } from "@/app/dashboard/actions";
import { createClient } from "@/lib/supabase/server";
import { ArrowUpRight, Bell, Building2, FileText, LogOut, ReceiptText, Wrench } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { IssueForm } from "./issue-form";

const money = (value: number) => `฿${Number(value).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;
const date = (value: string) => new Date(`${value}T00:00:00+07:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
const invoiceLabels: Record<string,string> = { draft: "ฉบับร่าง", issued: "รอชำระ", overdue: "เกินกำหนด", paid: "ชำระแล้ว", void: "ยกเลิก" };
const jobLabels: Record<string,string> = { open: "รอดำเนินการ", in_progress: "กำลังซ่อม", completed: "เสร็จแล้ว", cancelled: "ยกเลิก" };
type Lease = { id: string; room_id: string; active: boolean; start_date: string; end_date: string; rooms: { room_number: string } | null };

export default async function TenantPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name,role").eq("id",user.id).maybeSingle();
  if (profile?.role !== "tenant") redirect("/dashboard");
  const [leasesResult,jobsResult,announcementsResult] = await Promise.all([
    supabase.from("leases").select("id,room_id,active,start_date,end_date,rooms(room_number)").eq("tenant_id",user.id).order("start_date",{ascending:false}),
    supabase.from("maintenance_requests").select("id,title,status,created_at,scheduled_date").eq("reported_by",user.id).order("created_at",{ascending:false}).limit(5),
    supabase.from("announcements").select("id,title,content,created_at").eq("published",true).order("created_at",{ascending:false}).limit(5),
  ]);
  const leases = (leasesResult.data??[]) as unknown as Lease[];
  const lease = leases.find(item=>item.active);
  const invoiceResult = leases.length ? await supabase.from("invoices").select("id,invoice_number,billing_month,due_date,total_amount,status").in("lease_id",leases.map(item=>item.id)).order("created_at",{ascending:false}) : {data:[],error:null};
  const invoices = invoiceResult.data??[];
  const paymentsResult = invoices.length ? await supabase.from("payments").select("id,invoice_id,amount,paid_at,method").in("invoice_id",invoices.map(item=>item.id)).order("paid_at",{ascending:false}) : {data:[],error:null};
  const payments = paymentsResult.data??[];
  const paid = new Map<string,number>();
  payments.forEach(payment=>paid.set(payment.invoice_id,(paid.get(payment.invoice_id)??0)+Number(payment.amount)));
  const outstanding = (invoice: typeof invoices[number]) => Math.max(0,Number(invoice.total_amount)-(paid.get(invoice.id)??0));
  const pending = invoices.filter(invoice=>["issued","overdue"].includes(invoice.status)&&outstanding(invoice)>0).sort((a,b)=>a.due_date.localeCompare(b.due_date));
  const balance = pending.reduce((sum,invoice)=>sum+outstanding(invoice),0);
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok"}).format(new Date());
  const error = leasesResult.error||invoiceResult.error||paymentsResult.error;
  return <main className="tenant-app">
    <header className="tenant-header"><div><Link href="/my-account" className="flex items-center gap-3"><span className="brand-symbol"><Building2 size={22}/></span><span><b className="block">Home Apartment</b><small className="text-slate-500">{lease?.rooms?.room_number?`ห้อง ${lease.rooms.room_number}`:"บัญชีผู้เช่า"}</small></span></Link><form action={logout}><button type="submit" className="icon-button" aria-label="ออกจากระบบ"><LogOut size={19}/></button></form></div></header>
    <div className="tenant-content"><div className="mb-6"><h1 className="text-2xl font-bold">สวัสดี, {profile.full_name}</h1><p className="mt-1 text-sm text-slate-500">ค่าใช้จ่ายและเรื่องสำคัญของห้องคุณ</p></div>
      <section className="tenant-balance"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2>ยอดที่ต้องชำระ</h2><strong>{error?"—":money(balance)}</strong><p className="mt-1 text-sm text-slate-500">{error?"โหลดข้อมูลการเงินไม่สำเร็จ กรุณาลองใหม่":pending[0]?`ครบกำหนดถัดไป ${date(pending[0].due_date)} · ${pending.length} ใบแจ้งหนี้`:"ไม่มีค่าใช้จ่ายค้างชำระ"}</p></div>{!error&&<span className="status-badge" data-tone={pending.some(invoice=>invoice.due_date<today)?"danger":pending.length?"warning":"success"}>{pending.some(invoice=>invoice.due_date<today)?"มีบิลเกินกำหนด":pending.length?"รอชำระ":"ชำระครบแล้ว"}</span>}</div><div className="tenant-links">{!error&&pending[0]&&<Link href={`/invoices/${pending[0].id}`} className="primary-button"><ReceiptText size={17}/>ดูบิลที่ต้องชำระ <ArrowUpRight size={16}/></Link>}<a href="#tenant-issues" className="secondary-button"><Wrench size={17}/>แจ้งซ่อม / ติดตามงาน</a><a href="#tenant-receipts" className="secondary-button"><FileText size={17}/>ใบเสร็จ</a></div></section>
      <div className="tenant-layout"><div>
        <section className="room-detail-card"><h2 className="flex items-center gap-2"><ReceiptText size={18} className="text-teal-700"/>ใบแจ้งหนี้ของฉัน</h2>{error?<p role="alert" className="text-sm text-rose-700">โหลดใบแจ้งหนี้ไม่สำเร็จ</p>:invoices.length?invoices.slice(0,12).map(invoice=>{const status=invoice.status==="issued"&&invoice.due_date<today?"overdue":invoice.status;return <Link className="detail-row" href={`/invoices/${invoice.id}`} key={invoice.id}><div><b>{invoice.invoice_number}</b><small>ครบกำหนด {date(invoice.due_date)}</small><span className="status-badge mt-1" data-tone={status==="paid"?"success":status==="overdue"?"danger":status==="issued"?"warning":undefined}>{invoiceLabels[status]??status}</span></div><div className="text-right"><b>{money(invoice.total_amount)}</b>{["issued","overdue"].includes(status)&&<small>คงเหลือ {money(outstanding(invoice))}</small>}<small className="mt-1 text-teal-700">ดูรายละเอียด →</small></div></Link>;}):<p className="empty-message">ยังไม่มีใบแจ้งหนี้</p>}</section>
        <section id="tenant-issues" className="room-detail-card"><h2 className="flex items-center gap-2"><Wrench size={18} className="text-teal-700"/>แจ้งปัญหาห้องพัก</h2>{lease?<IssueForm/>:<p className="text-sm text-slate-500">ยังไม่มีสัญญาที่ใช้งาน กรุณาติดต่อผู้ดูแลอพาร์ตเมนต์</p>}<h3 className="mb-2 mt-6 font-semibold">ติดตามงานซ่อมล่าสุด</h3>{jobsResult.error?<p role="alert" className="text-sm text-rose-700">โหลดสถานะงานซ่อมไม่สำเร็จ</p>:jobsResult.data?.length?jobsResult.data.map(job=><div className="detail-row" key={job.id}><div><b>{job.title}</b><small>{job.scheduled_date?`นัด ${date(job.scheduled_date)}`:"รอผู้ดูแลนัดหมาย"}</small></div><span className="status-badge" data-tone={job.status==="completed"?"success":job.status==="cancelled"?undefined:"warning"}>{jobLabels[job.status]??job.status}</span></div>):<p className="text-sm text-slate-500">ยังไม่มีงานแจ้งซ่อม</p>}</section>
        <section id="tenant-receipts" className="room-detail-card"><h2>ประวัติชำระและใบเสร็จ</h2>{error?<p role="alert" className="text-sm text-rose-700">โหลดประวัติรับชำระไม่สำเร็จ</p>:payments.length?payments.slice(0,10).map(payment=><Link className="detail-row" key={payment.id} href={`/receipts/${payment.id}`}><div><b>{money(payment.amount)}</b><small>{new Date(payment.paid_at).toLocaleDateString("th-TH",{timeZone:"Asia/Bangkok"})} · {({cash:"เงินสด",transfer:"โอนเงิน",qr:"QR Code"} as Record<string,string>)[payment.method]??payment.method}</small></div><span className="text-teal-700">เปิดใบเสร็จ →</span></Link>):<p className="empty-message">ยังไม่มีประวัติชำระเงิน</p>}</section>
      </div><div>
        <section className="room-detail-card"><h2 className="flex items-center gap-2"><FileText size={18} className="text-teal-700"/>สัญญาของฉัน</h2>{leasesResult.error?<p role="alert" className="text-sm text-rose-700">โหลดสัญญาไม่สำเร็จ</p>:lease?<dl><div className="detail-row"><dt>ห้องพัก</dt><dd className="font-semibold">{lease.rooms?.room_number??"—"}</dd></div><div className="detail-row"><dt>เริ่มสัญญา</dt><dd>{date(lease.start_date)}</dd></div><div className="detail-row"><dt>สิ้นสุดสัญญา</dt><dd>{date(lease.end_date)}</dd></div></dl>:<p className="text-sm text-slate-500">ไม่มีสัญญาที่ใช้งาน</p>}</section>
        <section className="room-detail-card"><h2 className="flex items-center gap-2"><Bell size={18} className="text-teal-700"/>ประกาศจากอพาร์ตเมนต์</h2>{announcementsResult.error?<p role="alert" className="text-sm text-rose-700">โหลดประกาศไม่สำเร็จ</p>:announcementsResult.data?.length?announcementsResult.data.map(item=><details key={item.id} className="border-b py-3 last:border-0"><summary className="cursor-pointer text-sm font-semibold">{item.title}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{item.content}</p></details>):<p className="text-sm text-slate-500">ยังไม่มีประกาศใหม่</p>}</section>
      </div></div>
    </div>
  </main>;
}
