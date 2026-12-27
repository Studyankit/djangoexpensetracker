import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Goal,
  Import,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ReceiptText,
  Settings,
  TrendingUp,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "../store";

const navigation = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Transactions", icon: ReceiptText },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/investments", label: "Investments", icon: TrendingUp },
  { to: "/loans", label: "Loans", icon: Landmark },
  { to: "/goals", label: "Goals", icon: Goal },
  { to: "/import", label: "Import Data", icon: Import },
  { to: "/insights", label: "AI Insights", icon: Bot },
  { to: "/reports", label: "Reports", icon: ReceiptText },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  const signOut = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 transform bg-navy p-5 text-white transition lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-xl font-bold">FinSight <span className="text-emerald-400">AI</span></p>
            <p className="text-xs text-slate-400">Your Money. Your Intelligence.</p>
          </div>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
        </div>
        <nav className="space-y-1">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${isActive ? "bg-emerald-500 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`}>
              <Icon size={19} /> {label}
            </NavLink>
          ))}
        </nav>
        <button onClick={signOut} className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-slate-800">
          <LogOut size={19} /> Sign out
        </button>
      </aside>

      <main className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white/90 px-4 backdrop-blur md:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <p className="hidden text-sm text-slate-500 md:block">Personal finance workspace</p>
          <button onClick={() => navigate("/transactions/add")} className="btn-primary">
            <Plus size={18} /> Add transaction
          </button>
        </header>
        <div className="mx-auto max-w-[1500px] p-4 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
