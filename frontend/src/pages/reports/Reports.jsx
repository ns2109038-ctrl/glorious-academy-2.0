import React from "react";
import { useOutletContext } from "react-router-dom";
import { Download } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import Stat from "../../components/common/Stat";

export function Reports() {
  const { showToast } = useOutletContext();
  const rows = [
    ["Daily users", "1,842"],
    ["Monthly users", "8,491"],
    ["Active users", "6,120"],
    ["Subscription users", "4,291"],
    ["Revenue", "₹18.6L"],
    ["Most watched courses", "Class 12 Physics"],
    ["Most downloaded", "Physics Chapter 4 Notes"],
    ["Teacher performance", "92% average completion"]
  ];

  const handleExport = () => {
    const csvHeader = "Metric,Value\n";
    const csvRows = rows.map(r => `"${r[0]}","${r[1]}"`).join("\n");
    const blob = new Blob([csvHeader + csvRows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "glorious_academy_platform_report.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Report exported to CSV successfully!");
  };

  return (
    <div>
      <PageTitle
        title="Admin Reports"
        subtitle="Platform usage, content, subscriptions, revenue and teacher performance."
        action={<button className="btn secondary" onClick={handleExport}><Download size={16}/> Export</button>}
      />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr><th>Metric</th><th>Value</th></tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r[0]}>
                <td>{r[0]}</td>
                <td><b>{r[1]}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export default Reports;
