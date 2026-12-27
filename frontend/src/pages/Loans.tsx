import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { api } from "../api";

type Loan = { id: number; name: string; principal: string; annual_interest_rate: string; emi: string; outstanding_principal: string };

export default function Loans() {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset } = useForm<any>();
  const loans = useQuery({ queryKey: ["loans"], queryFn: async () => (await api.get<Loan[]>("/loans/")).data });
  const create = useMutation({
    mutationFn: (values: any) => api.post("/loans/", values),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["loans"] }); reset(); },
  });
  return (
    <div>
      <h1 className="page-title">Loan tracker</h1>
      <p className="muted mt-1">Record loan terms and outstanding principal.</p>
      <form onSubmit={handleSubmit((values) => create.mutate(values))} className="card mt-7 grid gap-4 md:grid-cols-3">
        <input className="field" placeholder="Loan name" {...register("name", { required: true })} />
        <select className="field" {...register("loan_type", { required: true })}><option value="HOME">Home Loan</option><option value="PERSONAL">Personal Loan</option><option value="EDUCATION">Education Loan</option><option value="VEHICLE">Vehicle Loan</option><option value="CREDIT_CARD">Credit Card</option><option value="OTHER">Other</option></select>
        <input className="field" type="number" step="0.01" placeholder="Principal" {...register("principal", { required: true })} />
        <input className="field" type="number" step="0.0001" placeholder="Annual interest %" {...register("annual_interest_rate", { required: true })} />
        <input className="field" type="date" {...register("start_date", { required: true })} />
        <input className="field" type="number" placeholder="Tenure months" {...register("tenure_months", { required: true })} />
        <input className="field" type="number" step="0.01" placeholder="EMI" {...register("emi", { required: true })} />
        <input className="field" type="number" step="0.01" placeholder="Outstanding principal" {...register("outstanding_principal", { required: true })} />
        <button className="btn-primary">Add loan</button>
      </form>
      <div className="mt-6 grid gap-4 md:grid-cols-2">{loans.data?.map((loan) => <article key={loan.id} className="card"><h2 className="font-bold">{loan.name}</h2><p className="muted mt-2">Outstanding ₹{Number(loan.outstanding_principal).toLocaleString("en-IN")}</p><p className="mt-3 text-sm">EMI ₹{Number(loan.emi).toLocaleString("en-IN")} · {loan.annual_interest_rate}% p.a.</p></article>)}</div>
    </div>
  );
}
