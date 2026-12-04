"use client";
import { Check, ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { Dialog } from "./dialog";

type Option = { value: string; label: string; detail?: string; keywords?: string };
export function SearchableSelect({ options, value, onChange, label, placeholder = "ค้นหาและเลือก", disabled = false }: {
  options: Option[]; value: string; onChange: (value: string) => void; label: string; placeholder?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query,setQuery] = useState("");
  const selected = options.find(option=>option.value===value);
  const filtered = options.filter(option=>`${option.label} ${option.detail??""} ${option.keywords??""}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div><p className="mb-1.5 text-sm font-medium">{label}</p><button type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${selected?.label??placeholder}`} onClick={()=>{setQuery("");setOpen(true);}} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-slate-300 px-3 py-2.5 text-left"><span className="min-w-0"><b className="block text-sm font-medium">{selected?.label??placeholder}</b>{selected?.detail&&<small className="block text-slate-500">{selected.detail}</small>}</span><ChevronDown size={18} className="shrink-0 text-slate-500"/></button>
    <Dialog open={open} onClose={()=>setOpen(false)} title={label}><div className="command-search"><Search size={19}/><input autoFocus aria-label={`ค้นหา${label}`} placeholder={placeholder} value={query} onChange={event=>setQuery(event.target.value)}/></div><div className="max-h-[50dvh] overflow-auto p-2">{filtered.map(option=><button type="button" key={option.value} onClick={()=>{onChange(option.value);setOpen(false);}} className="flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left hover:bg-teal-50"><span><b className="block text-sm font-semibold">{option.label}</b>{option.detail&&<small className="text-slate-500">{option.detail}</small>}</span>{value===option.value&&<Check size={18} className="text-teal-700"/>}</button>)}{!filtered.length&&<p role="status" className="empty-message">ไม่พบรายการ ลองค้นด้วยเลขห้องหรือชื่อผู้เช่า</p>}</div><p className="command-hint">พบ {filtered.length} รายการ · เลือกรายการเพื่อตรวจสอบรายละเอียด</p></Dialog>
  </div>;
}
