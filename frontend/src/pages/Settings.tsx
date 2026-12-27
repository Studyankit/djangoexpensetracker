import { useState } from "react";

export default function Settings() {
  const [dark, setDark] = useState(false);
  return (
    <div>
      <h1 className="page-title">Settings</h1>
      <p className="muted mt-1">Workspace preferences.</p>
      <section className="card mt-7 max-w-2xl">
        <label className="flex items-center justify-between">
          <div><p className="font-semibold">Dark interface</p><p className="muted mt-1">A preference for this browser session.</p></div>
          <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} className="h-5 w-5 accent-emerald-600" />
        </label>
        <div className="mt-6 border-t pt-6"><p className="font-semibold">Currency</p><p className="muted mt-1">Indian Rupee (INR) is used for financial display.</p></div>
      </section>
    </div>
  );
}
