import Link from "next/link";
import { Inbox, type LucideIcon } from "lucide-react";

export function EmptyState({ title, description, actionLabel, actionHref, icon: Icon = Inbox, className = "" }: { title: string; description: string; actionLabel?: string; actionHref?: string; icon?: LucideIcon; className?: string }) {
  return <div className={`px-5 py-10 text-center sm:py-14 ${className}`}><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><Icon aria-hidden="true" size={23}/></span><h3 className="mt-4 font-semibold text-slate-900">{title}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>{actionLabel && actionHref && <Link href={actionHref} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">{actionLabel}</Link>}</div>;
}
