"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface UsageEvent {
  api: string;
  success: boolean;
  created_at: string;
}

interface Props {
  usage: UsageEvent[];
}

interface DayBucket {
  date: string;
  success: number;
  errors: number;
}

function bucketByDay(usage: UsageEvent[]): DayBucket[] {
  const map: Record<string, DayBucket> = {};

  for (const event of usage) {
    const date = new Date(event.created_at).toLocaleDateString("en-US", {
      month: "short", day: "numeric",
    });
    if (!map[date]) map[date] = { date, success: 0, errors: 0 };
    if (event.success) map[date].success++;
    else map[date].errors++;
  }

  // Fill last 7 days even if no data
  const days: DayBucket[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    days.push(map[label] ?? { date: label, success: 0, errors: 0 });
  }

  return days;
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-xs">
      <p className="text-zinc-400 mb-2">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className={p.name === "errors" ? "text-red-400" : "text-green-400"}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

export default function UsageChart({ usage }: Props) {
  const data = bucketByDay(usage);
  const hasData = data.some(d => d.success > 0 || d.errors > 0);

  if (!hasData) {
    return (
      <div className="h-36 flex items-center justify-center text-zinc-700 text-sm">
        No calls yet — make your first proxy request to see data here.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={140}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
        <defs>
          <linearGradient id="successGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="errorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
        <XAxis dataKey="date" tick={{ fill: "#52525b", fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: "#52525b", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip content={<CustomTooltip />} />
        <Area type="monotone" dataKey="success" stroke="#22c55e" strokeWidth={1.5} fill="url(#successGrad)" />
        <Area type="monotone" dataKey="errors" stroke="#ef4444" strokeWidth={1.5} fill="url(#errorGrad)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
