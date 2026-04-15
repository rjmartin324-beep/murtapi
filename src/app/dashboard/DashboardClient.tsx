"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import UsageChart from "@/components/UsageChart";

interface ApiKey {
  id: string;
  key_prefix: string;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

interface Credential {
  api: string;
  shop_domain: string | null;
  expires_at: string | null;
  updated_at: string;
}

interface UsageEvent {
  api: string;
  success: boolean;
  error_code: string | null;
  created_at: string;
}

interface Props {
  user: { id: string; email: string };
  keys: ApiKey[];
  credentials: Credential[];
  usage: UsageEvent[];
}

function credentialStatus(cred: Credential): "ok" | "expiring" | "expired" {
  if (!cred.expires_at) return "ok";
  const ms = new Date(cred.expires_at).getTime() - Date.now();
  if (ms < 0) return "expired";
  if (ms < 10 * 60 * 1000) return "expiring";
  return "ok";
}

const STATUS_DOT = {
  ok: "bg-green-500",
  expiring: "bg-yellow-500",
  expired: "bg-red-500",
};

export default function DashboardClient({ user, keys: initialKeys, credentials, usage }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [keys, setKeys] = useState<ApiKey[]>(initialKeys);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [creatingKey, setCreatingKey] = useState(false);

  // Active shop selector — used to show the X-Shop-Domain header value
  const shopDomains = Array.from(
    new Set(credentials.filter(c => c.shop_domain).map(c => c.shop_domain as string))
  );
  const [activeShop, setActiveShop] = useState<string | null>(shopDomains[0] ?? null);

  // Usage summary
  const totalCalls = usage.length;
  const successCalls = usage.filter(u => u.success).length;
  const errorCalls = totalCalls - successCalls;
  const byApi: Record<string, number> = {};
  for (const u of usage) byApi[u.api] = (byApi[u.api] ?? 0) + 1;

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/dashboard/login");
  }

  async function createKey() {
    setCreatingKey(true);
    const res = await fetch("/api/dashboard/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName || "Default" }),
    });
    const data = await res.json();
    if (data.key) {
      setNewKeyValue(data.key);
      setKeys(prev => [{ id: data.id, key_prefix: data.prefix, name: newKeyName || "Default", created_at: new Date().toISOString(), last_used_at: null }, ...prev]);
      setNewKeyName("");
    }
    setCreatingKey(false);
  }

  async function revokeKey(keyId: string) {
    await fetch(`/api/dashboard/keys/${keyId}`, { method: "DELETE" });
    setKeys(prev => prev.filter(k => k.id !== keyId));
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      {/* Nav */}
      <nav className="border-b border-zinc-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <a href="/" className="text-xl font-bold text-white tracking-tight">MurtAPI</a>
            <span className="text-zinc-700">·</span>
            <span className="text-zinc-500 text-sm">Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-zinc-600 text-xs font-mono">{user.email}</span>
            <button onClick={signOut} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">Sign out</button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">

        {/* Usage summary */}
        <section>
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">Last 7 days</p>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Total calls", value: totalCalls },
              { label: "Successful", value: successCalls },
              { label: "Errors", value: errorCalls },
            ].map(({ label, value }) => (
              <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <p className="text-3xl font-bold text-white mb-1">{value}</p>
                <p className="text-zinc-500 text-sm">{label}</p>
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">
              Calls over time
              <span className="ml-3 normal-case">
                <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1" />
                <span className="text-zinc-600 mr-3">success</span>
                <span className="inline-block w-2 h-2 rounded-full bg-red-500 mr-1" />
                <span className="text-zinc-600">errors</span>
              </span>
            </p>
            <UsageChart usage={usage} />
          </div>

          {Object.keys(byApi).length > 0 && (
            <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">By API</p>
              <div className="flex flex-wrap gap-3">
                {Object.entries(byApi).sort((a, b) => b[1] - a[1]).map(([api, count]) => (
                  <div key={api} className="flex items-center gap-2 bg-zinc-800 rounded-lg px-3 py-1.5">
                    <span className="text-zinc-300 text-sm font-mono">{api}</span>
                    <span className="text-zinc-500 text-xs">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* API Keys */}
        <section>
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">API Keys</p>

          {newKeyValue && (
            <div className="mb-4 bg-zinc-900 border border-zinc-700 rounded-xl p-5">
              <p className="text-xs text-zinc-400 mb-2">Copy your key now — it won&apos;t be shown again.</p>
              <code className="block text-sm text-green-400 font-mono bg-zinc-950 rounded-lg px-4 py-3 break-all">{newKeyValue}</code>
              <button onClick={() => { navigator.clipboard.writeText(newKeyValue); }} className="mt-3 text-xs text-zinc-400 hover:text-white transition-colors">Copy to clipboard</button>
            </div>
          )}

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden mb-4">
            {keys.length === 0 ? (
              <div className="p-6 text-center text-zinc-600 text-sm">No API keys yet. Create one below.</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs uppercase tracking-wide">Name</th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs uppercase tracking-wide">Key</th>
                    <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs uppercase tracking-wide">Last used</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {keys.map(k => (
                    <tr key={k.id} className="border-b border-zinc-800/50 last:border-0">
                      <td className="px-5 py-3 text-zinc-300">{k.name}</td>
                      <td className="px-5 py-3 font-mono text-zinc-500 text-xs">{k.key_prefix}...</td>
                      <td className="px-5 py-3 text-zinc-600 text-xs">{k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : "Never"}</td>
                      <td className="px-5 py-3 text-right">
                        <button onClick={() => revokeKey(k.id)} className="text-xs text-zinc-600 hover:text-red-400 transition-colors">Revoke</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={newKeyName}
              onChange={e => setNewKeyName(e.target.value)}
              placeholder="Key name (optional)"
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
            />
            <button
              onClick={createKey}
              disabled={creatingKey}
              className="bg-white text-black px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-200 transition-colors disabled:opacity-40"
            >
              {creatingKey ? "Creating..." : "Create key"}
            </button>
          </div>
        </section>

        {/* Connected shops */}
        {(() => {
          const shops = new Map<string, Credential[]>();
          const noShop: Credential[] = [];
          for (const cred of credentials) {
            if (cred.shop_domain) {
              const list = shops.get(cred.shop_domain) ?? [];
              list.push(cred);
              shops.set(cred.shop_domain, list);
            } else {
              noShop.push(cred);
            }
          }
          if (shops.size === 0 && noShop.length === 0) return null;

          const shopHealth = (creds: Credential[]) => {
            const statuses = creds.map(credentialStatus);
            if (statuses.includes("expired")) return "expired";
            if (statuses.includes("expiring")) return "expiring";
            return "ok";
          };

          return (
            <>
              {shops.size > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono">
                      Connected Shops
                      <span className="ml-2 normal-case text-zinc-600">({shops.size} shop{shops.size !== 1 ? "s" : ""})</span>
                    </p>
                    {activeShop && (
                      <span className="text-xs text-zinc-500 font-mono">
                        Active: <span className="text-zinc-300">{activeShop}</span>
                      </span>
                    )}
                  </div>
                  <div className="space-y-3">
                    {Array.from(shops.entries()).map(([domain, creds]) => {
                      const health = shopHealth(creds);
                      const isActive = activeShop === domain;
                      return (
                        <button
                          key={domain}
                          type="button"
                          onClick={() => setActiveShop(domain)}
                          className={`w-full text-left bg-zinc-900 border rounded-xl p-5 transition-colors ${
                            isActive
                              ? "border-white/30 ring-1 ring-white/10"
                              : "border-zinc-800 hover:border-zinc-700"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${STATUS_DOT[health]}`} />
                              <span className="font-mono text-sm text-white">{domain}</span>
                              {isActive && (
                                <span className="text-xs bg-white/10 text-zinc-300 px-2 py-0.5 rounded-full">active</span>
                              )}
                            </div>
                            <span className="text-zinc-600 text-xs">{creds.length} API{creds.length !== 1 ? "s" : ""}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {creds.map((cred, i) => {
                              const s = credentialStatus(cred);
                              return (
                                <span key={i} className="inline-flex items-center gap-1.5 bg-zinc-800 rounded-lg px-3 py-1">
                                  <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[s]}`} />
                                  <span className="text-zinc-300 text-xs font-mono">{cred.api}</span>
                                </span>
                              );
                            })}
                          </div>
                          {isActive && (
                            <p className="mt-3 text-zinc-600 text-xs font-mono">
                              X-Shop-Domain: {domain}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Non-shop credentials (Stripe, Klaviyo, etc.) */}
              {noShop.length > 0 && (
                <section>
                  <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-4">Other Credentials</p>
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-zinc-800">
                          <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs uppercase tracking-wide">API</th>
                          <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs uppercase tracking-wide">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {noShop.map((cred, i) => {
                          const status = credentialStatus(cred);
                          return (
                            <tr key={i} className="border-b border-zinc-800/50 last:border-0">
                              <td className="px-5 py-3 font-mono text-zinc-300 text-xs">{cred.api}</td>
                              <td className="px-5 py-3">
                                <span className="inline-flex items-center gap-1.5 text-xs">
                                  <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[status]}`} />
                                  <span className="text-zinc-400">{status}</span>
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          );
        })()}

      </div>
    </div>
  );
}
