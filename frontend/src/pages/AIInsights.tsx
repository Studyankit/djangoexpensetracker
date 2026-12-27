import { useQuery } from "@tanstack/react-query";
import { Bot, ShieldCheck } from "lucide-react";
import { api } from "../api";

type Insight = { category: string; title: string; description: string; evidence: Record<string, number> };

export default function AIInsights() {
  const { data = [], isLoading } = useQuery({ queryKey: ["insights"], queryFn: async () => (await api.get<Insight[]>("/insights/")).data });
  return (
    <div>
      <h1 className="page-title">AI financial insights</h1>
      <p className="muted mt-1">Rule-based observations grounded in your recorded data.</p>
      <div className="mt-7 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <ShieldCheck className="shrink-0" size={20} />
        <p>Insights run locally without an external AI key. No financial records are sent to an external model.</p>
      </div>
      {isLoading ? <div className="card mt-6 animate-pulse h-40" /> : <div className="mt-6 grid gap-4 md:grid-cols-2">{data.map((insight) => <article key={insight.title} className="card"><div className="flex items-center gap-3"><span className="rounded-xl bg-emerald-50 p-2 text-emerald-700"><Bot size={20} /></span><div><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">{insight.category}</p><h2 className="font-bold">{insight.title}</h2></div></div><p className="mt-4 text-sm leading-6 text-slate-600">{insight.description}</p></article>)}</div>}
    </div>
  );
}
