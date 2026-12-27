import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { api } from "../api";

type Goal = { id: number; name: string; target_amount: string; current_amount: string; target_date: string };

export default function Goals() {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset } = useForm<any>();
  const goals = useQuery({ queryKey: ["goals"], queryFn: async () => (await api.get<Goal[]>("/goals/")).data });
  const create = useMutation({ mutationFn: (values: any) => api.post("/goals/", values), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["goals"] }); reset(); } });
  return (
    <div>
      <h1 className="page-title">Financial goals</h1>
      <p className="muted mt-1">Track progress toward your recorded targets.</p>
      <form onSubmit={handleSubmit((values) => create.mutate(values))} className="card mt-7 grid gap-4 md:grid-cols-4">
        <input className="field" placeholder="Goal name" {...register("name", { required: true })} />
        <input className="field" type="number" step="0.01" placeholder="Target amount" {...register("target_amount", { required: true })} />
        <input className="field" type="number" step="0.01" placeholder="Current amount" {...register("current_amount", { required: true })} />
        <input className="field" type="date" {...register("target_date", { required: true })} />
        <button className="btn-primary md:col-span-4">Add goal</button>
      </form>
      <div className="mt-6 grid gap-4 md:grid-cols-2">{goals.data?.map((goal) => {
        const progress = Math.min(100, Number(goal.current_amount) / Number(goal.target_amount) * 100);
        return <article key={goal.id} className="card"><div className="flex justify-between"><h2 className="font-bold">{goal.name}</h2><span className="text-sm text-slate-500">{progress.toFixed(0)}%</span></div><div className="mt-4 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${progress}%` }} /></div><p className="muted mt-3">₹{Number(goal.current_amount).toLocaleString("en-IN")} of ₹{Number(goal.target_amount).toLocaleString("en-IN")} · {goal.target_date}</p></article>;
      })}</div>
    </div>
  );
}
