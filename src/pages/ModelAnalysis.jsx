import { useMemo, useState } from "react";
import {
  ChartNoAxesCombined,
  Package,
  Clock3,
  ClipboardList,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import ExcelImporter from "../features/model-analysis/ExcelImporter";

function formatNumber(value) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function getModelSummary(records, lowThreshold, highThreshold) {
  const totalOutput = records.reduce(
    (sum, record) => sum + (record.actualOutput ?? 0),
    0,
  );

  const workingHourRecords = records.filter(
    (record) => record.workingHour !== null,
  );

  const totalWorkingHours = workingHourRecords.reduce(
    (sum, record) => sum + record.workingHour,
    0,
  );

  const efficiencyRecords = records.filter(
    (record) => record.efficiency !== null,
  );

  const lowRecords = efficiencyRecords.filter(
    (record) => record.efficiency < lowThreshold,
  );

  const normalRecords = efficiencyRecords.filter(
    (record) =>
      record.efficiency >= lowThreshold && record.efficiency < highThreshold,
  );

  const highRecords = efficiencyRecords.filter(
    (record) => record.efficiency >= highThreshold,
  );

  return {
    totalOutput,
    totalRecords: records.length,
    totalWorkingHours,
    averageWorkingHours:
      workingHourRecords.length > 0
        ? totalWorkingHours / workingHourRecords.length
        : 0,
    lowRecords,
    normalRecords,
    highRecords,
    efficiencyRecords,
  };
}

// Count every non-empty root-cause cell equally.
function getRootCauseCounts(records) {
  const counts = {};

  records.forEach((record) => {
    const causes = [
      record.rootCauses?.first,
      record.rootCauses?.second,
      record.rootCauses?.third,
    ];

    causes.forEach((cause) => {
      const name = String(cause ?? "").trim();

      if (!name) return;

      counts[name] = (counts[name] || 0) + 1;
    });
  });

  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function MetricCard({ title, value, description, icon: Icon, color = "blue" }) {
  const colorClasses = {
    blue: "bg-blue-500/10 text-blue-500",
    green: "bg-green-500/10 text-green-500",
    red: "bg-red-500/10 text-red-500",
    amber: "bg-amber-500/10 text-amber-500",
    violet: "bg-violet-500/10 text-violet-500",
  };

  return (
    <div className="card">
      <div className="card-body">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{title}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
            {description && (
              <p className="mt-1 text-xs text-muted">{description}</p>
            )}
          </div>

          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colorClasses[color]}`}
          >
            <Icon size={20} />
          </div>
        </div>
      </div>
    </div>
  );
}

function RootCauseTable({ title, records, color }) {
  const causes = getRootCauseCounts(records);

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="section-title">{title}</h3>
        <p className="text-sm text-muted">
          {causes.reduce((sum, cause) => sum + cause.count, 0)} total
          occurrences
        </p>
      </div>

      <div className="card-body">
        {causes.length === 0 ? (
          <p className="text-sm text-muted">
            No root causes recorded for this group.
          </p>
        ) : (
          <div className="space-y-4">
            {causes.slice(0, 10).map((cause, index) => {
              const maximum = causes[0].count;
              const percentage = (cause.count / maximum) * 100;

              return (
                <div key={cause.name} className="space-y-1">
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span className="flex-1">
                      <span className="mr-2 text-muted">{index + 1}.</span>
                      {cause.name}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {cause.count}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                    <div
                      className={`h-full rounded-full ${color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function EfficiencyBadge({ efficiency, lowThreshold, highThreshold }) {
  if (efficiency === null || efficiency === undefined) {
    return <span className="text-muted">-</span>;
  }

  if (efficiency < lowThreshold) {
    return (
      <span className="inline-flex rounded-md bg-red-500/10 px-2 py-1 text-xs font-semibold text-red-500">
        {efficiency.toFixed(2)}% · Low
      </span>
    );
  }

  if (efficiency >= highThreshold) {
    return (
      <span className="inline-flex rounded-md bg-green-500/10 px-2 py-1 text-xs font-semibold text-green-600">
        {efficiency.toFixed(2)}% · High
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-md bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-600">
      {efficiency.toFixed(2)}% · Normal
    </span>
  );
}

export default function ModelAnalysis() {
  const [productionData, setProductionData] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");

  const [lowThreshold, setLowThreshold] = useState(60);
  const [highThreshold, setHighThreshold] = useState(90);

  const [activeSection, setActiveSection] = useState("overview");

  function handleDataImported(records) {
    setProductionData(records);

    const firstModel = records[0]?.modelName || "";
    setSelectedModel(firstModel);
    setActiveSection("overview");
  }

  const modelNames = useMemo(
    () => [...new Set(productionData.map((record) => record.modelName))],
    [productionData],
  );

  const allModelSummaries = useMemo(() => {
    return modelNames.map((modelName) => {
      const modelRecords = productionData.filter(
        (record) => record.modelName === modelName,
      );

      return {
        modelName,
        ...getModelSummary(modelRecords, lowThreshold, highThreshold),
      };
    });
  }, [productionData, modelNames, lowThreshold, highThreshold]);

  const selectedRecords = useMemo(
    () => productionData.filter((record) => record.modelName === selectedModel),
    [productionData, selectedModel],
  );

  const selectedSummary = useMemo(
    () => getModelSummary(selectedRecords, lowThreshold, highThreshold),
    [selectedRecords, lowThreshold, highThreshold],
  );

  const allModelsTotalOutput = allModelSummaries.reduce(
    (sum, model) => sum + model.totalOutput,
    0,
  );

  const allModelsTotalRecords = productionData.length;

  const thresholdsValid =
    Number.isFinite(lowThreshold) &&
    Number.isFinite(highThreshold) &&
    lowThreshold >= 0 &&
    highThreshold <= 100 &&
    lowThreshold < highThreshold;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <ChartNoAxesCombined size={23} />
          </div>

          <div>
            <h1 className="page-title">Model Analysis</h1>
            <p className="mt-1 text-sm text-muted">
              Production performance, output and root cause analysis by shoe
              model
            </p>
          </div>
        </div>
      </div>

      {/* Excel Import */}
      <ExcelImporter onDataImported={handleDataImported} />

      {productionData.length > 0 && (
        <>
          {/* Efficiency Settings */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <TrendingUp size={19} className="text-blue-500" />
                <h2 className="section-title">Efficiency Threshold Settings</h2>
              </div>

              <p className="text-sm text-muted">
                Change the thresholds to update efficiency classifications
                across all models.
              </p>
            </div>

            <div className="card-body space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Low Efficiency Threshold (%)
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={lowThreshold}
                    onChange={(event) =>
                      setLowThreshold(Number(event.target.value))
                    }
                    className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--card-bg)] px-3 py-2 text-[var(--text-color)] outline-none focus:border-blue-500"
                  />

                  <p className="mt-1 text-xs text-muted">
                    Records below this value are classified as low.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    High Efficiency Threshold (%)
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={highThreshold}
                    onChange={(event) =>
                      setHighThreshold(Number(event.target.value))
                    }
                    className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--card-bg)] px-3 py-2 text-[var(--text-color)] outline-none focus:border-blue-500"
                  />

                  <p className="mt-1 text-xs text-muted">
                    Records at or above this value are classified as high.
                  </p>
                </div>
              </div>

              {!thresholdsValid ? (
                <p className="flex items-center gap-2 text-sm text-red-500">
                  <AlertTriangle size={17} />
                  Enter valid thresholds between 0 and 100. The high threshold
                  must be greater than the low threshold.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-red-500/10 p-3">
                    <p className="text-sm font-semibold text-red-500">
                      Low Efficiency
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Below {lowThreshold}%
                    </p>
                  </div>

                  <div className="rounded-lg bg-amber-500/10 p-3">
                    <p className="text-sm font-semibold text-amber-600">
                      Normal Efficiency
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {lowThreshold}% to below {highThreshold}%
                    </p>
                  </div>

                  <div className="rounded-lg bg-green-500/10 p-3">
                    <p className="text-sm font-semibold text-green-600">
                      High Efficiency
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {highThreshold}% and above
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {thresholdsValid && (
            <>
              {/* Navigation */}
              <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {[
                  { id: "overview", label: "Model Overview" },
                  { id: "analysis", label: "Model Analysis" },
                  { id: "records", label: "Production Records" },
                ].map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                      activeSection === section.id
                        ? "bg-blue-500 text-white"
                        : "bg-[var(--bg-secondary)] text-muted hover:text-[var(--text-color)]"
                    }`}
                  >
                    {section.label}
                  </button>
                ))}
              </div>

              {/* Model Overview */}
              {activeSection === "overview" && (
                <div className="space-y-5">
                  <div>
                    <h2 className="section-title">
                      All Models Production Overview
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Production output and record counts for every imported
                      model.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <MetricCard
                      title="Total Actual Output"
                      value={formatNumber(allModelsTotalOutput)}
                      description="Pairs across all imported models"
                      icon={Package}
                      color="green"
                    />

                    <MetricCard
                      title="Total Production Records"
                      value={formatNumber(allModelsTotalRecords)}
                      description="Valid imported production rows"
                      icon={ClipboardList}
                      color="blue"
                    />

                    <MetricCard
                      title="Models Found"
                      value={formatNumber(modelNames.length)}
                      description="Worksheets with valid production records"
                      icon={ChartNoAxesCombined}
                      color="violet"
                    />
                  </div>

                  <div className="card">
                    <div className="card-header">
                      <h3 className="section-title">
                        Production Output by Model
                      </h3>
                      <p className="text-sm text-muted">
                        Total output is the sum of Actual Output for each model.
                      </p>
                    </div>

                    <div className="card-body">
                      <div className="max-h-[550px] overflow-auto rounded-lg border border-[var(--border-color)]">
                        <table className="w-full min-w-[750px] border-separate border-spacing-0 text-left text-sm">
                          <thead className="sticky top-0 z-20">
                            <tr>
                              {[
                                "Model",
                                "Total Actual Output",
                                "Production Records",
                                "Total Working Hours",
                                "Low Efficiency",
                                "High Efficiency",
                              ].map((heading) => (
                                <th
                                  key={heading}
                                  className="whitespace-nowrap border-b border-[var(--border-color)] bg-slate-100 px-4 py-3 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                >
                                  {heading}
                                </th>
                              ))}
                            </tr>
                          </thead>

                          <tbody>
                            {allModelSummaries.map((model) => (
                              <tr
                                key={model.modelName}
                                className="border-b border-[var(--border-color)] hover:bg-[var(--bg-secondary)]"
                              >
                                <td className="px-4 py-3 font-semibold">
                                  {model.modelName}
                                </td>

                                <td className="px-4 py-3 font-semibold text-green-600">
                                  {formatNumber(model.totalOutput)}
                                </td>

                                <td className="px-4 py-3">
                                  {formatNumber(model.totalRecords)}
                                </td>

                                <td className="px-4 py-3">
                                  {formatNumber(model.totalWorkingHours)}
                                </td>

                                <td className="px-4 py-3 text-red-500">
                                  {model.lowRecords.length}
                                </td>

                                <td className="px-4 py-3 text-green-600">
                                  {model.highRecords.length}
                                </td>
                              </tr>
                            ))}
                          </tbody>

                          <tfoot className="sticky bottom-0">
                            <tr className="font-semibold">
                              <td className="border-t border-[var(--border-color)] bg-slate-100 px-4 py-3 dark:bg-slate-800">
                                All Models Total
                              </td>
                              <td className="border-t border-[var(--border-color)] bg-slate-100 px-4 py-3 text-green-600 dark:bg-slate-800">
                                {formatNumber(allModelsTotalOutput)}
                              </td>
                              <td className="border-t border-[var(--border-color)] bg-slate-100 px-4 py-3 dark:bg-slate-800">
                                {formatNumber(allModelsTotalRecords)}
                              </td>
                              <td className="border-t border-[var(--border-color)] bg-slate-100 px-4 py-3 dark:bg-slate-800">
                                {formatNumber(
                                  allModelSummaries.reduce(
                                    (sum, model) =>
                                      sum + model.totalWorkingHours,
                                    0,
                                  ),
                                )}
                              </td>
                              <td className="border-t border-[var(--border-color)] bg-slate-100 px-4 py-3 text-red-500 dark:bg-slate-800">
                                {allModelSummaries.reduce(
                                  (sum, model) => sum + model.lowRecords.length,
                                  0,
                                )}
                              </td>
                              <td className="border-t border-[var(--border-color)] bg-slate-100 px-4 py-3 text-green-600 dark:bg-slate-800">
                                {allModelSummaries.reduce(
                                  (sum, model) =>
                                    sum + model.highRecords.length,
                                  0,
                                )}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Individual Model Analysis */}
              {activeSection === "analysis" && (
                <div className="space-y-5">
                  <div>
                    <h2 className="section-title">Individual Model Analysis</h2>
                    <p className="mt-1 text-sm text-muted">
                      Select a model to examine its production performance and
                      root causes.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {modelNames.map((modelName) => (
                      <button
                        key={modelName}
                        type="button"
                        onClick={() => setSelectedModel(modelName)}
                        className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                          selectedModel === modelName
                            ? "bg-blue-500 text-white"
                            : "bg-[var(--bg-secondary)] text-muted hover:text-[var(--text-color)]"
                        }`}
                      >
                        {modelName}
                      </button>
                    ))}
                  </div>

                  {selectedModel && (
                    <>
                      <div>
                        <h3 className="text-lg font-semibold">
                          {selectedModel}
                        </h3>
                        <p className="text-sm text-muted">
                          Individual production performance
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <MetricCard
                          title="Total Actual Output"
                          value={formatNumber(selectedSummary.totalOutput)}
                          description="Total pairs produced"
                          icon={Package}
                          color="green"
                        />

                        <MetricCard
                          title="Production Records"
                          value={formatNumber(selectedSummary.totalRecords)}
                          description="Valid production rows"
                          icon={ClipboardList}
                          color="blue"
                        />

                        <MetricCard
                          title="Total Working Hours"
                          value={formatNumber(
                            selectedSummary.totalWorkingHours,
                          )}
                          description="Sum of recorded working hours"
                          icon={Clock3}
                          color="violet"
                        />

                        <MetricCard
                          title="Low Efficiency Records"
                          value={formatNumber(
                            selectedSummary.lowRecords.length,
                          )}
                          description={`Below ${lowThreshold}%`}
                          icon={AlertTriangle}
                          color="red"
                        />

                        <MetricCard
                          title="Normal Efficiency Records"
                          value={formatNumber(
                            selectedSummary.normalRecords.length,
                          )}
                          description={`${lowThreshold}% to below ${highThreshold}%`}
                          icon={TrendingUp}
                          color="amber"
                        />

                        <MetricCard
                          title="High Efficiency Records"
                          value={formatNumber(
                            selectedSummary.highRecords.length,
                          )}
                          description={`${highThreshold}% and above`}
                          icon={CheckCircle2}
                          color="green"
                        />
                      </div>

                      <div className="card">
                        <div className="card-header">
                          <h3 className="section-title">
                            Efficiency Distribution
                          </h3>
                          <p className="text-sm text-muted">
                            Based on the current threshold settings.
                          </p>
                        </div>

                        <div className="card-body space-y-4">
                          {[
                            {
                              label: "Low",
                              count: selectedSummary.lowRecords.length,
                              color: "bg-red-500",
                            },
                            {
                              label: "Normal",
                              count: selectedSummary.normalRecords.length,
                              color: "bg-amber-500",
                            },
                            {
                              label: "High",
                              count: selectedSummary.highRecords.length,
                              color: "bg-green-500",
                            },
                          ].map((group) => {
                            const total =
                              selectedSummary.efficiencyRecords.length;
                            const percentage =
                              total > 0 ? (group.count / total) * 100 : 0;

                            return (
                              <div key={group.label} className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span className="font-medium">
                                    {group.label}
                                  </span>
                                  <span className="text-muted">
                                    {group.count} records (
                                    {percentage.toFixed(1)}%)
                                  </span>
                                </div>

                                <div className="h-3 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                                  <div
                                    className={`h-full rounded-full ${group.color}`}
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}

                          <p className="text-xs text-muted">
                            Records without an efficiency value are excluded
                            from this distribution.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        <RootCauseTable
                          title="Root Causes in Low-Efficiency Records"
                          records={selectedSummary.lowRecords}
                          color="bg-red-500"
                        />

                        <RootCauseTable
                          title="Root Causes in High-Efficiency Records"
                          records={selectedSummary.highRecords}
                          color="bg-green-500"
                        />
                      </div>

                      <div className="card">
                        <div className="card-header">
                          <h3 className="section-title">
                            Working Hour and Actual Output
                          </h3>
                          <p className="text-sm text-muted">
                            Production records for {selectedModel}.
                          </p>
                        </div>

                        <div className="card-body">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                              <p className="text-sm text-muted">
                                Total Actual Output
                              </p>
                              <p className="mt-1 text-xl font-semibold text-green-600">
                                {formatNumber(selectedSummary.totalOutput)}
                              </p>
                            </div>

                            <div>
                              <p className="text-sm text-muted">
                                Total Working Hours
                              </p>
                              <p className="mt-1 text-xl font-semibold">
                                {formatNumber(
                                  selectedSummary.totalWorkingHours,
                                )}
                              </p>
                            </div>

                            <div>
                              <p className="text-sm text-muted">
                                Average Working Hours per Record
                              </p>
                              <p className="mt-1 text-xl font-semibold">
                                {formatNumber(
                                  selectedSummary.averageWorkingHours,
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-muted">
                        Root-cause counts indicate how often a cause was
                        recorded in each efficiency group. They do not, by
                        themselves, establish that the cause produced the
                        efficiency result.
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Production Records */}
              {activeSection === "records" && (
                <div className="space-y-5">
                  <div>
                    <h2 className="section-title">Production Records</h2>
                    <p className="mt-1 text-sm text-muted">
                      View all imported records for each model.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {modelNames.map((modelName) => (
                      <button
                        key={modelName}
                        type="button"
                        onClick={() => setSelectedModel(modelName)}
                        className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                          selectedModel === modelName
                            ? "bg-blue-500 text-white"
                            : "bg-[var(--bg-secondary)] text-muted hover:text-[var(--text-color)]"
                        }`}
                      >
                        {modelName}
                      </button>
                    ))}
                  </div>

                  {selectedModel && (
                    <>
                      <div>
                        <h3 className="font-semibold">{selectedModel}</h3>
                        <p className="text-sm text-muted">
                          {selectedRecords.length} production records
                        </p>
                      </div>

                      <div className="max-h-[650px] overflow-auto rounded-xl border border-[var(--border-color)]">
                        <table className="w-full min-w-[1400px] border-separate border-spacing-0 text-left text-sm">
                          <thead className="sticky top-0 z-20">
                            <tr>
                              {[
                                "#",
                                "Date",
                                "Line",
                                "Article",
                                "Model ID",
                                "Working Hour",
                                "Actual Output",
                                "Efficiency",
                                "1st Root Cause",
                                "2nd Root Cause",
                                "3rd Root Cause",
                              ].map((heading) => (
                                <th
                                  key={heading}
                                  className="whitespace-nowrap border-b border-[var(--border-color)] bg-slate-100 px-4 py-3 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                >
                                  {heading}
                                </th>
                              ))}
                            </tr>
                          </thead>

                          <tbody>
                            {selectedRecords.map((record, index) => (
                              <tr
                                key={`${record.modelName}-${index}`}
                                className="transition-colors hover:bg-blue-50 dark:hover:bg-slate-700/60"
                              >
                                <td className="border-b border-[var(--border-color)] px-4 py-3 text-muted">
                                  {index + 1}
                                </td>
                                <td className="whitespace-nowrap border-b border-[var(--border-color)] px-4 py-3">
                                  {record.date}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3">
                                  {record.line}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3">
                                  {record.article}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3">
                                  {record.modelId || "-"}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3 text-center">
                                  {record.workingHour ?? "-"}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3 text-center">
                                  {record.actualOutput === null
                                    ? "-"
                                    : formatNumber(record.actualOutput)}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3">
                                  <EfficiencyBadge
                                    efficiency={record.efficiency}
                                    lowThreshold={lowThreshold}
                                    highThreshold={highThreshold}
                                  />
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3">
                                  {record.rootCauses.first || "-"}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3">
                                  {record.rootCauses.second || "-"}
                                </td>
                                <td className="border-b border-[var(--border-color)] px-4 py-3">
                                  {record.rootCauses.third || "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
