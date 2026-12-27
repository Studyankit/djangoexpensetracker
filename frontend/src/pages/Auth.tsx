import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuthStore } from "../store";

export default function AuthPage() {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      if (register) {
        await api.post("/auth/register/", {
          username: form.get("username"),
          email: form.get("email"),
          password: form.get("password"),
        });
      }
      const { data } = await api.post("/auth/login/", {
        username: form.get("username"),
        password: form.get("password"),
      });
      localStorage.setItem("finsight_access", data.access);
      localStorage.setItem("finsight_refresh", data.refresh);
      setAuthenticated(true);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to authenticate.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-navy lg:grid-cols-2">
      <section className="hidden flex-col justify-between p-14 text-white lg:flex">
        <div>
          <p className="text-2xl font-bold">FinSight <span className="text-emerald-400">AI</span></p>
          <p className="mt-2 text-sm text-slate-400">Your Money. Your Intelligence.</p>
        </div>
        <div>
          <h1 className="max-w-xl text-5xl font-bold leading-tight">Understand your money. Shape your future.</h1>
          <p className="mt-6 max-w-lg text-lg text-slate-300">Track cash flow, investments, loans and goals with clear, evidence-based financial insights.</p>
        </div>
        <p className="text-xs text-slate-500">Private by design. Your records remain isolated to your account.</p>
      </section>
      <section className="flex items-center justify-center bg-slate-50 p-6">
        <form onSubmit={submit} className="card w-full max-w-md p-8">
          <h2 className="text-3xl font-bold">{register ? "Create account" : "Welcome back"}</h2>
          <p className="muted mt-2">{register ? "Start your private financial workspace." : "Sign in to continue."}</p>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="mt-7 space-y-4">
            <input className="field" name="username" placeholder="Username" required />
            {register && <input className="field" name="email" type="email" placeholder="Email" required />}
            <input className="field" name="password" type="password" placeholder="Password" minLength={8} required />
          </div>
          <button className="btn-primary mt-6 w-full" disabled={loading}>{loading ? "Please wait..." : register ? "Create account" : "Sign in"}</button>
          <button type="button" onClick={() => setRegister(!register)} className="mt-5 w-full text-sm font-semibold text-emerald-700">
            {register ? "Already have an account? Sign in" : "New here? Create an account"}
          </button>
        </form>
      </section>
    </main>
  );
}
