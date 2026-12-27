import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api";
import type { DashboardData } from "../types";

export default function Analytics() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get<DashboardData>("/dashboard/")).data,
  });
  if (isLoading) return <div className="card animate-pulse h-80" />;
  if (!data) return <div className="card">No analytics available.</div>;

  return (
    <div>
      <h1 className="page-title">Cash flow analytics</h1>
      <p className="muted mt-1">Calculated from your stored transactions.</p>
      <section className="card mt-7">
        <h2 className="font-bold">Monthly cash flow</h2>
        <div className="mt-6 h-96">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.monthly_trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="income" stackId="1" stroke="#10b981" fill="#a7f3d0" />
              <Area type="monotone" dataKey="expense" stackId="2" stroke="#ef4444" fill="#fecaca" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
