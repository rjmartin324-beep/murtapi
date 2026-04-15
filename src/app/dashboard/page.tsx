import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/dashboard/login");

  // Fetch API keys
  const { data: keys } = await supabase
    .from("api_keys")
    .select("id, key_prefix, name, created_at, last_used_at")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  // Fetch credentials health
  const { data: credentials } = await supabase
    .from("credentials")
    .select("api, shop_domain, expires_at, updated_at")
    .eq("user_id", user.id);

  // Fetch recent usage
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: usage } = await supabase
    .from("usage_events")
    .select("api, success, error_code, created_at")
    .eq("user_id", user.id)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <DashboardClient
      user={{ id: user.id, email: user.email ?? "" }}
      keys={keys ?? []}
      credentials={credentials ?? []}
      usage={usage ?? []}
    />
  );
}
