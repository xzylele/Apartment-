import type { Metadata } from "next";
import "./globals.css";
import "./theme.css";
import "./theme-refinements.css";
import "./theme-mobile.css";
import "./theme-overlay.css";
import "./workspace.css";
import { AppShell } from "@/components/app-shell";
import { FeedbackProvider } from "@/components/feedback-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Apartment Manager",
  description: "ระบบบริหารอพาร์ตเมนต์",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
    : { data: null };
  const role = profile?.role === "owner" || profile?.role === "staff" || profile?.role === "tenant"
    ? profile.role
    : null;

  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("apartment-theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <FeedbackProvider>
          <AppShell role={role}>{children}</AppShell>
          <ThemeToggle />
        </FeedbackProvider>
      </body>
    </html>
  );
}
