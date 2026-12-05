import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
export function PageHeader({ title, description, icon: Icon, backHref = "/dashboard", actions }: {
  title: string; description?: string; icon: LucideIcon; backHref?: string | null; actions?: ReactNode;
}) {
  return <header className="page-header"><div className="page-header-inner"><div className="page-heading">
    {backHref && <Link href={backHref} className="icon-button page-back" aria-label={backHref === "/dashboard" ? "กลับหน้าภาพรวม" : "กลับหน้าก่อนหน้า"}><ArrowLeft size={20} aria-hidden="true"/></Link>}
    <span className="page-icon"><Icon size={21}/></span><div><h1>{title}</h1>{description && <p>{description}</p>}</div>
  </div>{actions && <div className="page-header-actions">{actions}</div>}</div></header>;
}
