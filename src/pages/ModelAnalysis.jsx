import { lazy, Suspense, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChartNoAxesCombined,
  FileSpreadsheet,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import ExcelImporter from "../features/model-analysis/ExcelImporter";

const ALL_MODELS = "";
const RootCauseChart = lazy(
  () => import("../features/model-analysis/RootCauseChart"),
);

function getRootCauseCounts(records) {
  const counts = {};

  records.forEach((record) => {
    const causes = record.rootCauses || {};

    [causes.first, causes.second, causes.third].forEach((cause) => {
      const value = String(cause || "").trim();

      if (value) {
        counts[value] = (counts[value] || 0) + 1;
      }
    });
  });

  return Object.entries(counts)
    .map(([cause, count]) => ({ cause, count }))
    .sort((a, b) => b.count - a.count);
}

function RootCauseTable({
  title,
  records,
  emptyMessage,
  barColor,
  description,
}) {
  const causes = useMemo(() => getRootCauseCounts(records), [records]);
  const chartCauses = causes.slice(0, 8);

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-xs text-muted">{description}</p>
      </div>

      <div className="card-body">
        {causes.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{emptyMessage}</p>
        ) : (
          <div className="space-y-5">
            <div
              role="group"
              aria-label={`${title} occurrence chart`}
              className="h-[320px]"
            >
              <Suspense
                fallback={
                  <p className="py-6 text-center text-sm text-muted">
                    Loading chart…
                  </p>
                }
              >
                <RootCauseChart
                  causes={chartCauses}
                  color={barColor}
                  title={title}
                />
              </Suspense>
            </div>
            {causes.length > chartCauses.length && (
              <p className="text-xs text-muted">
                Chart shows the top {chartCauses.length} causes. See the table
                below for all causes.
              </p>
            )}

            <div className="max-h-[320px] overflow-auto">
              <table className="w-full min-w-[300px] text-sm">
                <thead className="sticky top-0 z-10 bg-[var(--surface)]">
                  <tr className="border-b border-[var(--border-color)] text-left text-muted">
                    <th className="px-3 py-3">Root Cause</th>
                    <th className="px-3 py-3 text-right">Occurrences</th>
                  </tr>
                </thead>
                <tbody>
                  {causes.map((item) => (
                    <tr
                      key={item.cause}
                      className="border-b border-[var(--border-color)] last:border-0"
                    >
                      <td className="px-3 py-3">{item.cause}</td>
                      <td className="px-3 py-3 text-right font-semibold">
                        {item.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number.toLocaleString(undefined, { maximumFractionDigits: 2 })
    : "—";
}

function EfficiencyRecordsTable({
  title,
  records,
  emptyMessage,
  efficiencyColor,
}) {
  return (
    <div className="card">
      <div className="card-header flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-sm text-muted">{records.length} records</span>
      </div>

      {records.length === 0 ? (
        <div className="card-body">
          <p className="py-4 text-center text-sm text-muted">{emptyMessage}</p>
        </div>
      ) : (
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[1200px] text-sm">
            <thead className="sticky top-0 z-10 bg-[var(--surface)]">
              <tr className="border-b border-[var(--border-color)] text-left text-muted">
                <th className="px-3 py-3">Model</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Line</th>
                <th className="px-3 py-3">Article</th>
                <th className="px-3 py-3">Model ID</th>
                <th className="px-3 py-3 text-right">Working Hours</th>
                <th className="px-3 py-3 text-right">Actual Output</th>
                <th className="px-3 py-3 text-right">Efficiency</th>
                <th className="px-3 py-3">1st Root Cause</th>
                <th className="px-3 py-3">2nd Root Cause</th>
                <th className="px-3 py-3">3rd Root Cause</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr
                  key={`${record.date}-${record.line}-${record.article}-${index}`}
                  className="border-b border-[var(--border-color)] last:border-0"
                >
                  <td className="px-3 py-3">{record.modelName || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {record.date || "—"}
                  </td>
                  <td className="px-3 py-3">{record.line || "—"}</td>
                  <td className="px-3 py-3">{record.article || "—"}</td>
                  <td className="px-3 py-3">{record.modelId || "—"}</td>
                  <td className="px-3 py-3 text-right">
                    {formatNumber(record.workingHour)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {formatNumber(record.actualOutput)}
                  </td>
                  <td
                    className={`px-3 py-3 text-right font-semibold ${efficiencyColor}`}
                  >
                    {formatNumber(record.efficiency)}%
                  </td>
                  <td className="px-3 py-3">
                    {record.rootCauses?.first || "—"}
                  </td>
                  <td className="px-3 py-3">
                    {record.rootCauses?.second || "—"}
                  </td>
                  <td className="px-3 py-3">
                    {record.rootCauses?.third || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="card">
      <div className="card-body flex min-h-[220px] flex-col items-center justify-center text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
          <FileSpreadsheet size={30} />
        </div>
        <h3 className="text-lg font-semibold">No Production Data</h3>
        <p className="mt-2 max-w-md text-sm text-muted">
          Upload your Excel workbook and load its records to view root-cause
          analysis by model and efficiency group.
        </p>
      </div>
    </div>
  );
}

export default function ModelAnalysis() {
  const [productionData, setProductionData] = useState([]);
  const [selectedModel, setSelectedModel] = useState(ALL_MODELS);
  const [lowThreshold, setLowThreshold] = useState("60");
  const [highThreshold, setHighThreshold] = useState("90");

  const lowValue = Number(lowThreshold);
  const highValue = Number(highThreshold);
  const thresholdsValid =
    lowThreshold !== "" &&
    highThreshold !== "" &&
    Number.isFinite(lowValue) &&
    Number.isFinite(highValue) &&
    lowValue >= 0 &&
    highValue <= 100 &&
    lowValue < highValue;

  const modelNames = useMemo(
    () =>
      [...new Set(productionData.map((record) => record.modelName))]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [productionData],
  );

  const selectedRecords = useMemo(
    () =>
      selectedModel === ALL_MODELS
        ? productionData
        : productionData.filter((record) => record.modelName === selectedModel),
    [productionData, selectedModel],
  );

  const efficiencyRecords = useMemo(
    () =>
      selectedRecords.filter(
        (record) =>
          record.efficiency !== null &&
          record.efficiency !== undefined &&
          record.efficiency !== "" &&
          Number.isFinite(Number(record.efficiency)),
      ),
    [selectedRecords],
  );

  const lowRecords = useMemo(
    () =>
      efficiencyRecords.filter(
        (record) => Number(record.efficiency) < lowValue,
      ),
    [efficiencyRecords, lowValue],
  );

  const highRecords = useMemo(
    () =>
      efficiencyRecords.filter(
        (record) => Number(record.efficiency) >= highValue,
      ),
    [efficiencyRecords, highValue],
  );

  function handleDataImported(records) {
    if (!Array.isArray(records) || records.length === 0) {
      console.error("No valid production records received.");
      return;
    }

    setProductionData(records);
    setSelectedModel(ALL_MODELS);
  }

  function handleClearData() {
    setProductionData([]);
    setSelectedModel(ALL_MODELS);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <ChartNoAxesCombined size={23} />
          </div>
          <div>
            <h1 className="page-title">Root Cause Analysis</h1>
            <p className="mt-1 text-sm text-muted">
              Compare low- and high-efficiency root causes for one model or all
              models.
            </p>
          </div>
        </div>

        {productionData.length > 0 && (
          <button
            type="button"
            onClick={handleClearData}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw size={16} />
            Load Different Workbook
          </button>
        )}
      </div>

      {productionData.length === 0 ? (
        <>
          <ExcelImporter onDataImported={handleDataImported} />
          <EmptyState />
        </>
      ) : (
        <div className="space-y-6">
          <section className="card">
            <div className="card-header flex items-center gap-2">
              <TrendingUp size={19} className="text-blue-600 dark:text-blue-400" />
              <h2 className="section-title">Analysis Settings</h2>
            </div>
            <div className="card-body grid gap-5 md:grid-cols-3">
              <div>
                <label
                  className="mb-2 block text-sm font-medium"
                  htmlFor="model-select"
                >
                  Model Scope
                </label>
                <select
                  id="model-select"
                  value={selectedModel}
                  onChange={(event) => setSelectedModel(event.target.value)}
                  className="select-field"
                >
                  <option value={ALL_MODELS}>All Models</option>
                  {modelNames.map((modelName) => (
                    <option key={modelName} value={modelName}>
                      {modelName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  className="mb-2 block text-sm font-medium"
                  htmlFor="low-threshold"
                >
                  Low Efficiency Below (%)
                </label>
                <input
                  id="low-threshold"
                  type="number"
                  min="0"
                  max="100"
                  value={lowThreshold}
                  onChange={(event) => setLowThreshold(event.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label
                  className="mb-2 block text-sm font-medium"
                  htmlFor="high-threshold"
                >
                  High Efficiency From (%)
                </label>
                <input
                  id="high-threshold"
                  type="number"
                  min="0"
                  max="100"
                  value={highThreshold}
                  onChange={(event) => setHighThreshold(event.target.value)}
                  className="input-field"
                />
              </div>

              {!thresholdsValid && (
                <div className="flex items-start gap-2 rounded-lg bg-red-500/10 p-3 text-sm text-red-500 md:col-span-3">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  Enter valid thresholds between 0 and 100. The low threshold
                  must be lower than the high threshold.
                </div>
              )}
            </div>
          </section>

          {thresholdsValid ? (
            <section className="space-y-4">
              <div className="space-y-4">
                <h2 className="section-title">
                  Production Rows in These Efficiency Ranges
                </h2>
                <EfficiencyRecordsTable
                  title={`Low Efficiency (below ${lowValue}%)`}
                  records={lowRecords}
                  emptyMessage="No production rows fall below the low-efficiency threshold."
                  efficiencyColor="text-red-500"
                />
                <EfficiencyRecordsTable
                  title={`High Efficiency (${highValue}% and above)`}
                  records={highRecords}
                  emptyMessage="No production rows meet the high-efficiency threshold."
                  efficiencyColor="text-emerald-500"
                />
              </div>

              <div>
                <h2 className="section-title">
                  Root Causes —{" "}
                  {selectedModel === ALL_MODELS ? "All Models" : selectedModel}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Root-cause occurrence counts for records in each efficiency
                  group.
                </p>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <RootCauseTable
                  title={`Low Efficiency · ${lowRecords.length} records`}
                  records={lowRecords}
                  emptyMessage="No root causes found for low-efficiency records."
                  description={`Below ${lowValue}% · occurrences by root cause`}
                  barColor="#ef4444"
                />
                <RootCauseTable
                  title={`High Efficiency · ${highRecords.length} records`}
                  records={highRecords}
                  emptyMessage="No root causes found for high-efficiency records."
                  description={`${highValue}% and above · occurrences by root cause`}
                  barColor="#10b981"
                />
              </div>

              <p className="text-sm text-muted">
                Root-cause counts show associations in the selected records;
                they do not prove causes of efficiency changes.
              </p>
            </section>
          ) : (
            <div className="card p-6 text-sm text-muted">
              Enter valid efficiency thresholds to view root-cause analysis.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
