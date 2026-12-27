import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { api } from "../api";

type Investment = { id: number; security_name: string; security_symbol: string; quantity: string; average_buy_price: string; current_price: string | null };
type Security = { id: number; symbol: string; name: string; asset_type: string };

export default function Investments() {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset } = useForm<{ symbol: string; name: string; asset_type: string; quantity: number; average_buy_price: number }>();
  const investments = useQuery({ queryKey: ["investments"], queryFn: async () => (await api.get<Investment[]>("/investments/")).data });
  const create = useMutation({
    mutationFn: async (values: any) => {
      const security = (await api.post<Security>("/securities/", { symbol: values.symbol, name: values.name, asset_type: values.asset_type })).data;
      await api.post("/investments/", { security: security.id, quantity: values.quantity, average_buy_price: values.average_buy_price });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["investments", "dashboard"] });
      reset();
    },
  });

  return (
    <div>
      <h1 className="page-title">Investments</h1>
      <p className="muted mt-1">Track manually entered holdings. Live prices are never fabricated.</p>
      <form onSubmit={handleSubmit((values) => create.mutate(values))} className="card mt-7 grid gap-4 md:grid-cols-5">
        <input className="field" placeholder="Symbol" {...register("symbol", { required: true })} />
        <input className="field" placeholder="Security name" {...register("name", { required: true })} />
        <select className="field" {...register("asset_type", { required: true })}><option value="STOCK">Stock</option><option value="MUTUAL_FUND">Mutual Fund</option><option value="ETF">ETF</option><option value="FD">Fixed Deposit</option></select>
        <input className="field" type="number" step="0.000001" placeholder="Quantity" {...register("quantity", { required: true, valueAsNumber: true })} />
        <input className="field" type="number" step="0.01" placeholder="Avg buy price" {...register("average_buy_price", { required: true, valueAsNumber: true })} />
        <button className="btn-primary md:col-span-5">Add holding</button>
      </form>
      <section className="card mt-6 overflow-x-auto p-0">
        {investments.data?.length ? <table className="w-full text-sm"><thead className="border-b bg-slate-50"><tr><th className="p-4 text-left">Security</th><th className="p-4 text-left">Quantity</th><th className="p-4 text-right">Avg buy</th><th className="p-4 text-right">Current price</th></tr></thead><tbody>{investments.data.map((item) => <tr key={item.id} className="border-b"><td className="p-4 font-semibold">{item.security_name} ({item.security_symbol})</td><td className="p-4">{item.quantity}</td><td className="p-4 text-right">₹{item.average_buy_price}</td><td className="p-4 text-right">{item.current_price ? `₹${item.current_price}` : "Not recorded"}</td></tr>)}</tbody></table> : <p className="p-8 text-center text-slate-500">No investments recorded.</p>}
      </section>
    </div>
  );
}
