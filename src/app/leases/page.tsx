import { FormLink } from "@/components/form-link";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { FileText, FileText as HeaderIcon, Home, UserRound } from "lucide-react";
import { redirect } from "next/navigation";
import { LeaseDirectory } from "./lease-directory";
import { LeaseForm } from "./lease-form";

type Lease = { id: string; tenant_id: string; start_date: string; end_date: string; rent_amount: number; deposit_amount: number; active: boolean; rooms: { room_number: string } | null; profiles: { full_name: string } | null };

export default async function LeasesPage({searchParams}:{searchParams:Promise<{roomId?:string}>}) {
  const params=await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["owner", "staff"].includes(profile.role)) redirect("/dashboard");
  const [leasesResult, roomsResult, tenantsResult] = await Promise.all([
    supabase.from("leases").select("id,tenant_id,start_date,end_date,rent_amount,deposit_amount,active,rooms(room_number),profiles!leases_tenant_id_fkey(full_name)").order("created_at", { ascending: false }),
    supabase.from("rooms").select("id,room_number,monthly_rent,deposit").eq("status", "vacant").is("deleted_at", null).order("room_number"),
    supabase.from("profiles").select("id,full_name").eq("role", "tenant").order("full_name"),
  ]);
  const leases = (leasesResult.data ?? []) as unknown as Lease[];
  const activeLeaseByTenant = new Map(leases.filter((lease) => lease.active).map((lease) => [lease.tenant_id, { roomNumber: lease.rooms?.room_number ?? "-", endDate: lease.end_date }]));
  const tenants = (tenantsResult.data ?? []).map((tenant) => ({ ...tenant, activeLease: activeLeaseByTenant.get(tenant.id) ?? null }));
  const activeCount = leases.filter((lease) => lease.active).length;

  return <main className="min-h-screen"><PageHeader title="สัญญาเช่า" description="การเข้าพัก ระยะสัญญา และการย้ายออก" icon={HeaderIcon} actions={<FormLink target="lease-form">ทำสัญญาใหม่</FormLink>}/><section className="mx-auto max-w-7xl px-5 py-8"><div className="grid gap-4 sm:grid-cols-3"><article className="rounded-2xl bg-white p-5"><FileText className="text-teal-600"/><p className="mt-3 text-sm text-slate-500">สัญญาทั้งหมด</p><p className="text-2xl font-bold">{leases.length}</p></article><article className="rounded-2xl bg-white p-5"><Home className="text-blue-600"/><p className="mt-3 text-sm text-slate-500">สัญญาที่ใช้งาน</p><p className="text-2xl font-bold">{activeCount}</p></article><article className="rounded-2xl bg-white p-5"><UserRound className="text-violet-600"/><p className="mt-3 text-sm text-slate-500">ห้องว่างพร้อมทำสัญญา</p><p className="text-2xl font-bold">{roomsResult.data?.length ?? 0}</p></article></div><div id="lease-form" className="mt-6"><LeaseForm key={params.roomId??"all"} rooms={roomsResult.data ?? []} tenants={tenants} initialRoomId={params.roomId}/></div><LeaseDirectory leases={leases}/></section></main>;
}