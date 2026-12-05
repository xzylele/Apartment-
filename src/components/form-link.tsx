"use client";
import { Plus } from "lucide-react";
export function FormLink({ target, children }: { target: string; children: React.ReactNode }) {
  return <a href={`#${target}`} className="primary-button" onClick={() => {
    const container = document.getElementById(target);
    const details = container?.querySelector("details");
    if (details) details.open = true;
    container?.querySelector<HTMLButtonElement>('button[aria-expanded="false"][aria-controls]')?.click();
  }}><Plus size={17}/>{children}</a>;
}
