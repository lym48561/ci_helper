import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  X,
  Database,
} from "lucide-react";

const HEADER_ROW = 20;

const REQUIRED_COLUMNS = {
  date: ["date"],
  line: ["line", "line name"],
  article: ["article", "article no", "article number"],
  modelId: ["model id", "modelid"],
  workingHour: ["working hour", "workinghour", "working hours"],
  actualOutput: ["actual output", "actualoutput", "actual output (pair)"],
  efficiency: ["efficiency", "eff"],
  rootCause1: ["1st root cause", "first root cause", "root cause 1"],
  rootCause2: ["2nd root cause", "second root cause", "root cause 2"],
  rootCause3: ["3rd root cause", "third root cause", "root cause 3"],
};

function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function findColumn(headers, aliases) {
  const normalizedAliases = aliases.map(normalizeHeader);

  return headers.findIndex((header) =>
    normalizedAliases.includes(normalizeHeader(header)),
  );
}

function parseNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const cleaned = String(value).trim().replace(/,/g, "").replace(/%/g, "");

  if (!cleaned) return null;

  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

// Check whether Excel's number format represents a percentage.
function isPercentageFormat(numberFormat) {
  if (!numberFormat) return false;

  // Remove quoted text and escaped characters from the format.
  const cleanedFormat = String(numberFormat)
    .replace(/"[^"]*"/g, "")
    .replace(/\\./g, "")
    .replace(/\[[^\]]*\]/g, "");

  return cleanedFormat.includes("%");
}

function parseEfficiency(value, numberFormat = "") {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  // Text containing % is already expressed as a percentage.
  if (typeof value === "string" && value.includes("%")) {
    return parseNumber(value);
  }

  const number = parseNumber(value);

  if (number === null) return null;

  // Excel percentage-formatted cells store ratios.
  // Example: 1.01 with 0.00% format means 101%.
  if (isPercentageFormat(numberFormat)) {
    return number * 100;
  }

  // Handle decimal ratios in cells without percentage formatting.
  // Example: 0.7739 means 77.39%.
  if (Math.abs(number) <= 1 && number !== 0) {
    return number * 100;
  }

  // Already expressed as percentage points.
  // Example: 101 means 101%.
  return number;
}

function parseDate(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatDate(value);
  }

  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);

    if (date) {
      return [
        date.y,
        String(date.m).padStart(2, "0"),
        String(date.d).padStart(2, "0"),
      ].join("-");
    }
  }

  const text = String(value).trim();

  if (!text) return "";

  const parsed = new Date(text);

  if (!Number.isNaN(parsed.getTime())) {
    return formatDate(parsed);
  }

  return text;
}

function formatDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getCell(row, index) {
  return index >= 0 ? row[index] : "";
}

function isEmptyRow(row) {
  return (
    !row ||
    row.every(
      (value) =>
        value === null || value === undefined || String(value).trim() === "",
    )
  );
}

function getColumnMap(headers) {
  const map = {};

  Object.entries(REQUIRED_COLUMNS).forEach(([key, aliases]) => {
    map[key] = findColumn(headers, aliases);
  });

  return map;
}

function isProductionSheet(columnMap) {
  return columnMap.date >= 0 && columnMap.line >= 0 && columnMap.article >= 0;
}

function ExcelImporter({ onDataImported }) {
  const fileInputRef = useRef(null);

  const [fileName, setFileName] = useState("");
  const [records, setRecords] = useState([]);
  const [modelSummary, setModelSummary] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [error, setError] = useState("");
  const [isImported, setIsImported] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  function resetImporter() {
    setFileName("");
    setRecords([]);
    setModelSummary([]);
    setWarnings([]);
    setError("");
    setIsImported(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setIsLoading(true);
    setError("");
    setWarnings([]);
    setRecords([]);
    setModelSummary([]);
    setIsImported(false);
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: true,
        cellNF: true,
      });

      const importedRecords = [];
      const summary = [];
      const importWarnings = [];

      workbook.SheetNames.forEach((sheetName) => {
        const worksheet = workbook.Sheets[sheetName];

        if (!worksheet) return;

        const rows = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          defval: "",
          raw: true,
        });

        if (!rows || rows.length <= HEADER_ROW) return;

        const headers = rows[HEADER_ROW];
        const columnMap = getColumnMap(headers);

        // Ignore dashboard and unrelated worksheets.
        if (!isProductionSheet(columnMap)) {
          return;
        }

        const missingColumns = Object.entries(columnMap)
          .filter(([, index]) => index < 0)
          .map(([key]) => key);

        if (missingColumns.length > 0) {
          importWarnings.push(
            `${sheetName}: Missing columns: ${missingColumns.join(", ")}`,
          );
        }

        let sheetRecordCount = 0;
        let skippedRows = 0;

        rows.slice(HEADER_ROW + 1).forEach((row, rowOffset) => {
          if (isEmptyRow(row)) {
            return;
          }

          // Actual Excel row index (zero-based).
          const excelRowIndex = HEADER_ROW + 1 + rowOffset;

          const date = parseDate(getCell(row, columnMap.date));

          const line = String(getCell(row, columnMap.line) ?? "").trim();

          const article = String(getCell(row, columnMap.article) ?? "").trim();

          // Skip incomplete rows.
          if (!date || !line || !article) {
            skippedRows++;
            return;
          }

          // Read the original Excel efficiency cell.
          const efficiencyCellAddress = XLSX.utils.encode_cell({
            r: excelRowIndex,
            c: columnMap.efficiency,
          });

          const efficiencyCell = worksheet[efficiencyCellAddress];

          const efficiencyValue =
            efficiencyCell?.v ?? getCell(row, columnMap.efficiency);

          const efficiencyFormat = efficiencyCell?.z ?? "";

          const record = {
            date,
            line,
            modelName: sheetName,
            article,

            modelId: String(getCell(row, columnMap.modelId) ?? "").trim(),

            workingHour: parseNumber(getCell(row, columnMap.workingHour)),

            actualOutput: parseNumber(getCell(row, columnMap.actualOutput)),

            efficiency: parseEfficiency(efficiencyValue, efficiencyFormat),

            rootCauses: {
              first: String(getCell(row, columnMap.rootCause1) ?? "").trim(),

              second: String(getCell(row, columnMap.rootCause2) ?? "").trim(),

              third: String(getCell(row, columnMap.rootCause3) ?? "").trim(),
            },
          };

          importedRecords.push(record);
          sheetRecordCount++;
        });

        if (sheetRecordCount > 0) {
          summary.push({
            modelName: sheetName,
            records: sheetRecordCount,
            skippedRows,
          });
        }
      });

      if (importedRecords.length === 0) {
        throw new Error(
          "No valid production records were found. Please check the worksheet names, header row, and required columns.",
        );
      }

      setRecords(importedRecords);
      setModelSummary(summary);
      setWarnings(importWarnings);
    } catch (err) {
      console.error("Excel import error:", err);

      setError(
        err.message ||
          "Unable to read this Excel file. Please check the workbook.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleImport() {
    if (records.length === 0) return;

    onDataImported(records);
    setIsImported(true);
  }

  const totalSkippedRows = modelSummary.reduce(
    (sum, model) => sum + model.skippedRows,
    0,
  );

  return (
    <div className="card">
      <div className="card-header">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
            <FileSpreadsheet size={21} />
          </div>

          <div>
            <h3 className="font-semibold">Excel Production Data Import</h3>
            <p className="mt-1 text-sm text-muted">
              Import production records from your model worksheets.
            </p>
          </div>
        </div>
      </div>

      <div className="card-body space-y-5">
        {/* File Upload */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-xl border-2 border-dashed border-[var(--border-color)] p-8 text-center transition hover:border-blue-500 hover:bg-blue-500/5"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Upload size={24} />
          </div>

          <p className="font-semibold">Click to select your Excel workbook</p>

          <p className="mt-1 text-sm text-muted">
            Supports .xlsx and .xls files
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="rounded-lg bg-blue-500/10 p-3 text-sm text-blue-600 dark:text-blue-400">
            Reading workbook and processing production records...
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Import Summary */}
        {records.length > 0 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={19} className="text-emerald-500" />
                <span className="font-semibold">{fileName}</span>
              </div>

              <button
                type="button"
                onClick={resetImporter}
                className="flex items-center gap-1 text-sm text-muted hover:text-red-500"
              >
                <X size={16} />
                Remove
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[var(--hover-bg)] p-4">
                <p className="text-sm text-muted">Valid Records</p>
                <p className="mt-2 text-2xl font-bold">
                  {records.length.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl bg-[var(--hover-bg)] p-4">
                <p className="text-sm text-muted">Models Found</p>
                <p className="mt-2 text-2xl font-bold">{modelSummary.length}</p>
              </div>

              <div className="rounded-xl bg-[var(--hover-bg)] p-4">
                <p className="text-sm text-muted">Skipped Rows</p>
                <p className="mt-2 text-2xl font-bold">
                  {totalSkippedRows.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Model List */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Database
                  size={18}
                  className="text-blue-600 dark:text-blue-400"
                />
                <h4 className="font-semibold">Imported Model Worksheets</h4>
              </div>

              <div className="max-h-[250px] overflow-auto rounded-lg border border-[var(--border-color)]">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-[var(--card-bg)]">
                    <tr className="border-b border-[var(--border-color)] text-left text-muted">
                      <th className="px-4 py-3">Model</th>
                      <th className="px-4 py-3 text-right">Records</th>
                    </tr>
                  </thead>

                  <tbody>
                    {modelSummary.map((model) => (
                      <tr
                        key={model.modelName}
                        className="border-b border-[var(--border-color)] last:border-0"
                      >
                        <td className="px-4 py-3 font-medium">
                          {model.modelName}
                        </td>

                        <td className="px-4 py-3 text-right">
                          {model.records.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Warnings */}
            {warnings.length > 0 && (
              <div className="rounded-lg bg-amber-500/10 p-4">
                <div className="mb-2 flex items-center gap-2 text-amber-500">
                  <AlertTriangle size={18} />
                  <span className="font-semibold">Import Warnings</span>
                </div>

                <ul className="list-inside list-disc space-y-1 text-sm text-muted">
                  {warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Load Button */}
            <button
              type="button"
              onClick={handleImport}
              disabled={isImported}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition ${
                isImported
                  ? "cursor-not-allowed bg-emerald-500/10 text-emerald-500"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              {isImported ? (
                <>
                  <CheckCircle2 size={19} />
                  Data Loaded Successfully
                </>
              ) : (
                <>
                  <Database size={19} />
                  Load {records.length.toLocaleString()} Records for Analysis
                </>
              )}
            </button>

            {isImported && (
              <p className="text-center text-sm text-emerald-500">
                Production data is now available in Model Analysis below.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ExcelImporter;
