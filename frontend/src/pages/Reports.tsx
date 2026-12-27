import { Download } from "lucide-react";
import { api } from "../api";

export default function Reports() {
  const download = async () => {
    const response = await api.get("/reports/summary.csv", { responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = "finsight-summary.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div>
      <h1 className="page-title">Reports</h1>
      <p className="muted mt-1">Export stored records in a portable format.</p>
      <article className="card mt-7 flex items-center justify-between">
        <div><h2 className="font-bold">Transaction summary</h2><p className="muted mt-1">CSV export of all your recorded transactions.</p></div>
        <button onClick={download} className="btn-primary"><Download size={18} /> Download CSV</button>
      </article>
    </div>
  );
}
