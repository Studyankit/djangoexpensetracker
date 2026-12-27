import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api";
import type { DashboardData } from "../types";

const formatINR = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);

export default function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get<DashboardData>("/dashboard/")).data,
  });

  if (isLoading) return <div className="card animate-pulse h-64" />;
  if (error || !data) return <div className="card text-red-700">Unable to load dashboard data.</div>;

  const cards = [
    { label: "Available balance", value: data.summary.available_balance, icon: Wallet, positive: true },
    { label: "Monthly income", value: data.summary.monthly_income, icon: ArrowUpRight, positive: true },
    { label: "Monthly expenses", value: data.summary.monthly_expense, icon: ArrowDownRight, positive: false },
    { label: "Investments", value: data.summary.total_investments, icon: ArrowUpRight, positive: true },
  ];

  return (
    <div>
      <div className="mb-7">
        <h1 className="page-title">Financial overview</h1>
        <p className="muted mt-1">Actual records from your private workspace.</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, positive }) => (
          <article key={label} className="card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <span className={`rounded-xl p-2 ${positive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}><Icon size={18} /></span>
            </div>
            <p className="mt-4 text-2xl font-bold">{formatINR(value)}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <article className="card xl:col-span-2">
          <h2 className="font-bold">Income vs expense</h2>
          <p className="muted">Last six months</p>
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_trend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value) => `₹${Math.round(value / 1000)}k`} />
                <Tooltip formatter={(value) => formatINR(Number(value))} />
                <Bar dataKey="income" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="card">
          <h2 className="font-bold">Expense distribution</h2>
          <p className="muted">By category</p>
          {data.category_distribution.length ? (
            <div className="mt-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.category_distribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} fill="#10b981" />
                  <Tooltip formatter={(value) => formatINR(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="mt-5 rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">Add expense records to see category distribution.</div>}
        </article>
      </section>
    </div>
  );
}
