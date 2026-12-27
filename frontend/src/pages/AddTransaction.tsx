import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import type { Account, Category } from "../types";

type FormValues = {
  account: number;
  category: number;
  transaction_type: "INCOME" | "EXPENSE" | "TRANSFER" | "INVESTMENT";
  amount: number;
  transaction_date: string;
  description: string;
};

export default function AddTransaction() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { register, handleSubmit } = useForm<FormValues>();
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: async () => (await api.get<Account[]>("/accounts/")).data });
  const categories = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get<Category[]>("/categories/")).data });
  const mutation = useMutation({
    mutationFn: (values: FormValues) => api.post("/transactions/", values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions", "dashboard"] });
      navigate("/transactions");
    },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="page-title">Add transaction</h1>
      <p className="muted mt-1">Enter actual cash flow. Investment purchases are not counted as expenses.</p>
      <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="card mt-7 space-y-5">
        <div className="grid gap-5 md:grid-cols-2">
          <label>Transaction type<select className="field mt-2" {...register("transaction_type", { required: true })}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option><option value="INVESTMENT">Investment</option><option value="TRANSFER">Transfer</option></select></label>
          <label>Amount<input className="field mt-2" type="number" step="0.01" min="0.01" {...register("amount", { required: true, valueAsNumber: true })} /></label>
          <label>Account<select className="field mt-2" {...register("account", { required: true, valueAsNumber: true })}>{accounts.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>Category<select className="field mt-2" {...register("category", { valueAsNumber: true })}><option value="">None</option>{categories.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>Date<input className="field mt-2" type="date" defaultValue={new Date().toISOString().slice(0, 10)} {...register("transaction_date", { required: true })} /></label>
          <label>Description<input className="field mt-2" {...register("description")} placeholder="Optional note" /></label>
        </div>
        {mutation.isError && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">The transaction could not be saved. Check account, category and amount.</p>}
        <button className="btn-primary w-full" disabled={mutation.isPending}>{mutation.isPending ? "Saving..." : "Save transaction"}</button>
      </form>
    </div>
  );
}
