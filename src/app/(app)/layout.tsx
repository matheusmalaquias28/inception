import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { hasSupabaseEnv } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = hasSupabaseEnv();
  let userName = "Modo demonstração";

  if (configured) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims?.sub) {
      redirect("/login");
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("nome")
      .eq("id", data.claims.sub)
      .maybeSingle();

    userName =
      profile?.nome ??
      (typeof data.claims.email === "string"
        ? data.claims.email.split("@")[0]
        : "Membro da equipe");
  }

  return <AppShell userName={userName}>{children}</AppShell>;
}
