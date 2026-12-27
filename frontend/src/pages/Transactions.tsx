import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { api } from "../api";
import type { Transaction } from "../types";

export default function Transactions() {
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => (await api.get<Transaction[]>("/transactions/")).data,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/transactions/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transactions", "dashboard"] }),
  });

  return (
    <div>
      <h1 className="page-title">Transactions</h1>
      <p className="muted mt-1">Search, review and remove recorded cash flows.</p>
      <div className="card mt-7 overflow-x-auto p-0">
        {isLoading ? <p className="p-6">Loading transactions...</p> : data.length === 0 ? (
          <div className="p-10 text-center text-slate-500">No transactions yet. Add your first transaction.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-500">
              <tr><th className="p-4">Date</th><th className="p-4">Type</th><th className="p-4">Description</th><th className="p-4">Account</th><th className="p-4 text-right">Amount</th><th /></tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="p-4">{item.transaction_date}</td>
                  <td className="p-4"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{item.transaction_type}</span></td>
                  <td className="p-4">{item.description || item.category_name || "—"}</td>
                  <td className="p-4">{item.account_name}</td>
                  <td className={`p-4 text-right font-semibold ${item.transaction_type === "INCOME" ? "text-emerald-700" : ""}`}>₹{Number(item.amount).toLocaleString("en-IN")}</td>
                  <td className="p-4"><button onClick={() => remove.mutate(item.id)} aria-label="Delete transaction" className="text-red-600"><Trash2 size={17} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
