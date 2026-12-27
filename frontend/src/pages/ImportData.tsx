import { useState, type FormEvent } from "react";
import { Upload } from "lucide-react";
import { api } from "../api";

export default function ImportData() {
  const [file, setFile] = useState<File | null>(null);
  const [dateColumn, setDateColumn] = useState("");
  const [amountColumn, setAmountColumn] = useState("");
  const [descriptionColumn, setDescriptionColumn] = useState("");
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file || !dateColumn || !amountColumn) {
      setError("Choose a file and map date and amount columns.");
      return;
    }
    const form = new FormData();
    form.append("file", file);
    form.append("mapping", JSON.stringify({ date: dateColumn, amount: amountColumn, description: descriptionColumn }));
    try {
      const response = await api.post("/import/", form);
      setResult(response.data);
      setError("");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Import failed.");
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="page-title">Import financial data</h1>
      <p className="muted mt-1">Upload a UTF-8 CSV, map columns, and review the import summary.</p>
      <form onSubmit={submit} className="card mt-7">
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed p-10 text-center hover:bg-slate-50">
          <Upload className="text-emerald-600" />
          <span className="mt-3 font-semibold">{file ? file.name : "Choose CSV file"}</span>
          <span className="muted mt-1">Maximum 5 MB</span>
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => setFile(event.target.files?.[0] || null)} />
        </label>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <label>Date column<input className="field mt-2" value={dateColumn} onChange={(e) => setDateColumn(e.target.value)} placeholder="Date" /></label>
          <label>Amount column<input className="field mt-2" value={amountColumn} onChange={(e) => setAmountColumn(e.target.value)} placeholder="Amount" /></label>
          <label>Description column<input className="field mt-2" value={descriptionColumn} onChange={(e) => setDescriptionColumn(e.target.value)} placeholder="Narration" /></label>
        </div>
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary mt-6 w-full">Import records</button>
      </form>
      {result && <div className="card mt-6"><h2 className="font-bold">Import complete</h2><p className="mt-3 text-sm text-slate-600">{result.imported} imported · {result.duplicates} duplicates · {result.invalid} invalid</p></div>}
    </div>
  );
}
