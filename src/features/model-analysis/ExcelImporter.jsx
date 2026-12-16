import { useState } from "react";
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import * as XLSX from "xlsx";

const HEADER_ROW = 20; // Excel Row 21

const REQUIRED_COLUMNS = {
  date: ["date"],
  line: ["line"],
  article: ["article"],
  modelId: ["modelid"],
  workingHour: ["workinghour"],
  actualOutput: ["actualoutput"],
  efficiency: ["efficiency"],
  rootCause1: ["1strootcause"],
  rootCause2: ["2ndrootcause"],
  rootCause3: ["3rdrootcause"],
};

function normalizeHeader(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function parseNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const number = Number(
    String(value).replace(/,/g, "").replace(/%/g, "").trim(),
  );

  return Number.isFinite(number) ? number : null;
}

function parseDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);

    if (parsed) {
      return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
    }
  }

  return String(value ?? "").trim();
}

function getColumnIndexes(headers) {
  const normalizedHeaders = headers.map(normalizeHeader);
  const indexes = {};

  for (const [field, aliases] of Object.entries(REQUIRED_COLUMNS)) {
    indexes[field] = normalizedHeaders.findIndex((header) =>
      aliases.includes(header),
    );
  }

  return indexes;
}

function isBlankRow(row) {
  return row.every((cell) => String(cell ?? "").trim() === "");
}

export default function ExcelImporter({ onDataImported }) {
  const [fileName, setFileName] = useState("");
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [skippedRows, setSkippedRows] = useState(0);
  const [importedSheets, setImportedSheets] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");

  async function handleFileChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setFileName(file.name);
    setRecords([]);
    setErrors([]);
    setSkippedRows(0);
    setImportedSheets([]);
    setSelectedModel("");
    setLoading(true);

    try {
      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: true,
      });

      const importedRecords = [];
      const importErrors = [];
      const validSheets = [];
      let skipped = 0;

      workbook.SheetNames.forEach((sheetName) => {
        const worksheet = workbook.Sheets[sheetName];

        if (!worksheet) return;

        const rows = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          defval: "",
          raw: true,
        });

        // Read headings from Excel Row 21
        const headers = rows[HEADER_ROW] || [];
        const indexes = getColumnIndexes(headers);

        // Ignore dashboard and non-production worksheets
        const essentialColumns = ["date", "line", "article"];

        const isProductionSheet = essentialColumns.every(
          (field) => indexes[field] !== -1,
        );

        if (!isProductionSheet) return;

        // Check remaining required columns
        const missingColumns = Object.entries(indexes)
          .filter(([, index]) => index === -1)
          .map(([field]) => field);

        if (missingColumns.length > 0) {
          importErrors.push(
            `${sheetName}: Missing columns: ${missingColumns.join(", ")}`,
          );
          return;
        }

        let sheetRecordCount = 0;

        // Read production data from Row 22
        rows.slice(HEADER_ROW + 1).forEach((row) => {
          if (isBlankRow(row)) {
            skipped++;
            return;
          }

          const record = {
            date: parseDate(row[indexes.date]),
            line: String(row[indexes.line] ?? "").trim(),
            modelName: sheetName,
            article: String(row[indexes.article] ?? "").trim(),
            modelId: String(row[indexes.modelId] ?? "").trim(),
            workingHour: parseNumber(row[indexes.workingHour]),
            actualOutput: parseNumber(row[indexes.actualOutput]),
            efficiency: parseNumber(row[indexes.efficiency]),
            rootCauses: {
              first: String(row[indexes.rootCause1] ?? "").trim(),
              second: String(row[indexes.rootCause2] ?? "").trim(),
              third: String(row[indexes.rootCause3] ?? "").trim(),
            },
          };

          // Skip incomplete records
          if (!record.date || !record.line || !record.article) {
            skipped++;
            return;
          }

          importedRecords.push(record);
          sheetRecordCount++;
        });

        if (sheetRecordCount > 0) {
          validSheets.push({
            name: sheetName,
            count: sheetRecordCount,
          });
        }
      });

      setRecords(importedRecords);
      setErrors(importErrors);
      setSkippedRows(skipped);
      setImportedSheets(validSheets);

      // Automatically select the first model
      if (validSheets.length > 0) {
        setSelectedModel(validSheets[0].name);
      }
    } catch (error) {
      setErrors([`Unable to read Excel file: ${error.message}`]);
    } finally {
      setLoading(false);
      event.target.value = "";
    }
  }

  function handleImport() {
    if (records.length === 0) return;

    onDataImported?.(records);
  }

  // Get records belonging to the selected model
  const selectedRecords = records.filter(
    (record) => record.modelName === selectedModel,
  );

  return (
    <div className="card">
      <div className="card-header">
        <div className="flex items-center gap-2">
          <FileSpreadsheet size={20} className="text-green-500" />
          <h2 className="section-title">Excel Import</h2>
        </div>

        <p className="text-muted">
          Upload a workbook containing production data for multiple shoe models.
        </p>
      </div>

      <div className="card-body space-y-5">
        {/* Upload */}
        <label className="flex cursor-pointer items-center justify-center gap-3 rounded-lg border-2 border-dashed border-[var(--border-color)] p-8 transition hover:border-blue-500">
          <Upload size={22} />

          <div>
            <p className="font-medium">Choose Excel Workbook</p>
            <p className="text-sm text-muted">.xlsx or .xls</p>
          </div>

          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {fileName && (
          <p className="text-sm text-muted">
            Selected file: <strong>{fileName}</strong>
          </p>
        )}

        {loading && <p className="text-sm text-muted">Reading workbook...</p>}

        {/* Import Summary */}
        {!loading && records.length > 0 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted">Total Records</p>
                <p className="text-2xl font-semibold text-green-500">
                  {records.length}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted">Models Found</p>
                <p className="text-2xl font-semibold">
                  {importedSheets.length}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted">Skipped Rows</p>
                <p className="text-2xl font-semibold">{skippedRows}</p>
              </div>
            </div>

            {/* Model Tabs */}
            <div>
              <h3 className="mb-3 text-sm font-semibold">Select Model</h3>

              <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {importedSheets.map((sheet) => (
                  <button
                    key={sheet.name}
                    type="button"
                    onClick={() => setSelectedModel(sheet.name)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                      selectedModel === sheet.name
                        ? "bg-blue-500 text-white"
                        : "bg-[var(--bg-secondary)] text-muted hover:text-[var(--text-color)]"
                    }`}
                  >
                    {sheet.name}
                    <span className="ml-2 opacity-75">({sheet.count})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Model Table */}
            {selectedModel && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{selectedModel}</h3>
                    <p className="text-sm text-muted">
                      {selectedRecords.length} production records
                    </p>
                  </div>
                </div>

                <div className="max-h-[600px] overflow-auto rounded-lg border border-[var(--border-color)]">
                  <table className="w-full min-w-[1400px] text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-[var(--card-bg)]">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Line</th>
                        <th className="p-3">Article</th>
                        <th className="p-3">Model ID</th>
                        <th className="p-3">Working Hour</th>
                        <th className="p-3">Actual Output</th>
                        <th className="p-3">Efficiency</th>
                        <th className="p-3">1st Root Cause</th>
                        <th className="p-3">2nd Root Cause</th>
                        <th className="p-3">3rd Root Cause</th>
                      </tr>
                    </thead>

                    <tbody>
                      {selectedRecords.map((record, index) => (
                        <tr
                          key={`${record.modelName}-${index}`}
                          className="border-t border-[var(--border-color)] hover:bg-[var(--bg-secondary)]"
                        >
                          <td className="p-3">{index + 1}</td>
                          <td className="p-3 whitespace-nowrap">
                            {record.date}
                          </td>
                          <td className="p-3">{record.line}</td>
                          <td className="p-3">{record.article}</td>
                          <td className="p-3">{record.modelId || "-"}</td>
                          <td className="p-3">{record.workingHour ?? "-"}</td>
                          <td className="p-3">{record.actualOutput ?? "-"}</td>
                          <td className="p-3">
                            {record.efficiency === null
                              ? "-"
                              : `${record.efficiency}%`}
                          </td>
                          <td className="p-3">
                            {record.rootCauses.first || "-"}
                          </td>
                          <td className="p-3">
                            {record.rootCauses.second || "-"}
                          </td>
                          <td className="p-3">
                            {record.rootCauses.third || "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs text-muted">
                  Scroll horizontally to see all columns and vertically to see
                  every record.
                </p>
              </div>
            )}

            {/* Import Button */}
            <button className="btn-primary" onClick={handleImport}>
              Import All {records.length} Records
            </button>

            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle2 size={17} />
              Workbook processed successfully.
            </div>
          </div>
        )}

        {/* Import Errors */}
        {errors.length > 0 && (
          <div className="space-y-2 text-sm text-red-500">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle size={18} />
              Import Errors
            </div>

            {errors.map((error, index) => (
              <p key={index}>{error}</p>
            ))}
          </div>
        )}

        {/* No Valid Records */}
        {!loading &&
          fileName &&
          records.length === 0 &&
          errors.length === 0 && (
            <p className="text-sm text-muted">
              No valid production records were found in this workbook.
            </p>
          )}
      </div>
    </div>
  );
}
