import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { ArrowRight, FileWarning, Gauge, BellRing as HeaderIcon, ScrollText, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { formatMoney as money, formatDateShort as shortDate } from "@/lib/format";

// Same formats and tones as the dashboard: overdue bills = rose, meters = amber, leases = violet.
const bangkokDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(d);

function Metric({ label, value, icon: Icon, tone }: { label: string; value: number; icon: LucideIcon; tone: string }) {
  return <article className="dashboard-metric"><div className="metric-heading"><span>{label}</span><Icon size={18} className={tone} aria-hidden="true" /></div><p className="metric-value">{value}</p></article>;
}

function Panel({ title, href, icon: Icon, tone, empty, children }: { title: string; href: string; icon: LucideIcon; tone: string; empty: string; children: ReactNode[] }) {
  return <section className="dashboard-panel">
    <div className="section-heading"><h2 className="flex items-center gap-2"><Icon size={18} className={tone} aria-hidden="true" />{title}</h2><Link href={href}>ดูทั้งหมด <ArrowRight size={15} aria-hidden="true" /></Link></div>
    {children.length ? <div>{children}</div> : <p className="empty-message">{empty}</p>}
  </section>;
}

export default async function Page() {
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await s.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!p || !["owner", "staff"].includes(p.role)) redirect("/dashboard");

  const now = new Date();
  const today = bangkokDay(now);
  const month = `${today.slice(0, 7)}-01`;
  const nearEnd = bangkokDay(new Date(now.getTime() + 30 * 86_400_000));
  const [{ data: invoices }, { data: leases }, { data: rooms }, { data: readings }] = await Promise.all([
    s.from("invoices").select("id,invoice_number,due_date,total_amount,rooms(room_number)").in("status", ["issued", "overdue"]).lte("due_date", today).order("due_date"),
    s.from("leases").select("id,end_date,rooms(room_number),profiles!leases_tenant_id_fkey(full_name)").eq("active", true).lte("end_date", nearEnd).order("end_date"),
    s.from("rooms").select("id,room_number").is("deleted_at", null).eq("status", "occupied"),
    s.from("meter_readings").select("room_id").eq("reading_month", month),
  ]);
  /* eslint-disable @typescript-eslint/no-explicit-any -- Supabase join rows are untyped here, as on the dashboard. */
  const dueInvoices: any[] = invoices ?? [];
  const endingLeases: any[] = leases ?? [];
  const recorded = new Set((readings ?? []).map((r: any) => r.room_id));
  const missing: any[] = (rooms ?? []).filter((r: any) => !recorded.has(r.id));
  /* eslint-enable @typescript-eslint/no-explicit-any */

  return <main>
    <PageHeader title="การแจ้งเตือน" description="งานและรายการที่ต้องติดตาม" icon={HeaderIcon} />
    <section>
      <div className="dashboard-metrics alerts-metrics">
        <Metric label="บิลครบกำหนด" value={dueInvoices.length} icon={FileWarning} tone="text-rose-700" />
        <Metric label="สัญญาใกล้หมด" value={endingLeases.length} icon={ScrollText} tone="text-violet-700" />
        <Metric label="ยังไม่จดมิเตอร์" value={missing.length} icon={Gauge} tone="text-amber-700" />
      </div>
      <div className="alerts-panels">
        <Panel title="บิลครบกำหนด" href="/invoices?status=overdue" icon={FileWarning} tone="text-rose-700" empty="ไม่มีบิลครบกำหนด">
          {dueInvoices.map(i => <Link key={i.id} href={`/invoices/${i.id}`} className="detail-row"><div><b>{i.invoice_number}</b><small>ห้อง {i.rooms?.room_number ?? "-"} · ครบกำหนด {shortDate(i.due_date)}</small></div><b>{money(Number(i.total_amount))}</b></Link>)}
        </Panel>
        <Panel title="สัญญาใกล้หมด" href="/leases" icon={ScrollText} tone="text-violet-700" empty="ไม่มีสัญญาหมดใน 30 วัน">
          {endingLeases.map(l => <Link key={l.id} href="/leases" className="detail-row"><div className="min-w-0"><b className="block truncate">ห้อง {l.rooms?.room_number ?? "-"} · {l.profiles?.full_name ?? "-"}</b><small>สิ้นสุด {shortDate(l.end_date)}</small></div></Link>)}
        </Panel>
        <Panel title="ยังไม่จดมิเตอร์" href="/meters" icon={Gauge} tone="text-amber-700" empty="จดมิเตอร์ครบทุกห้องแล้ว">
          {missing.map(r => <Link key={r.id} href="/meters" className="detail-row"><b>ห้อง {r.room_number}</b><ArrowRight size={15} aria-hidden="true" /></Link>)}
        </Panel>
      </div>
    </section>
  </main>;
}
