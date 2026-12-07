import { useState } from "react";
import { ClipboardCheck, AlertCircle, CheckCircle2 } from "lucide-react";

const floors = ["B3", "B4", "A4"];
const totalLines = 7;

function normalize(value) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function getLineSet(value) {
  return new Set(
    value
      .split(/[\n\r\t,]+/)
      .map(normalize)
      .filter(Boolean),
  );
}

function createLineName(floor, type, number) {
  return `S02-${floor}-${type}-${String(number).padStart(2, "0")}`;
}

function StatusBadge({ complete, children }) {
  return (
    <span className={complete ? "badge-success" : "badge-danger"}>
      {children}
    </span>
  );
}

function WorkHourList({ lines, types }) {
  if (!lines.length) return null;

  return (
    <div className="mt-3 space-y-2 border-t border-[var(--border-color)] pt-3">
      {lines.map((line) => (
        <div key={line} className="space-y-1">
          <p className="break-all text-sm font-medium">{line}</p>

          <div className="flex flex-wrap gap-2">
            {types.map((type) => (
              <span
                key={`${line}-${type}`}
                className="rounded-md bg-[var(--surface-secondary)] px-2 py-1 text-xs text-muted"
              >
                {type}: 0.1 WH
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function FloorResult({ floor, assemblySet, stitchingSet }) {
  const assemblyLines = Array.from({ length: totalLines }, (_, index) =>
    createLineName(floor, "Assembly", index + 1),
  );

  const stitchingLines = Array.from({ length: totalLines }, (_, index) =>
    createLineName(floor, "Stitching", index + 1),
  );

  const missingAssembly = assemblyLines.filter(
    (line) => !assemblySet.has(normalize(line)),
  );

  const availableAssembly = assemblyLines.filter((line) =>
    assemblySet.has(normalize(line)),
  );

  const missingStitching = availableAssembly
    .map((assemblyLine) => {
      const number = assemblyLine.split("-").pop();
      return createLineName(floor, "Stitching", Number(number));
    })
    .filter((line) => !stitchingSet.has(normalize(line)));

  const assemblyComplete = missingAssembly.length === 0;
  const stitchingComplete = missingStitching.length === 0;

  return (
    <div className="card overflow-hidden">
      <div className="card-header flex items-center justify-between">
        <h3 className="section-title">{floor} Floor</h3>

        <span className="text-xs text-muted">
          {totalLines - missingAssembly.length}/{totalLines} Assembly
        </span>
      </div>

      <div className="card-body space-y-5">
        {/* Assembly status */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-semibold text-sm">Assembly</p>

            <StatusBadge complete={assemblyComplete}>
              {assemblyComplete
                ? "7/7 Found"
                : `${missingAssembly.length} Missing`}
            </StatusBadge>
          </div>

          {missingAssembly.length > 0 && (
            <>
              <p className="text-xs text-muted">Missing Assembly Lines</p>

              <WorkHourList
                lines={missingAssembly}
                types={["Cutting", "Stitching", "Assembly"]}
              />
            </>
          )}
        </div>

        <div className="border-t border-[var(--border-color)]" />

        {/* Stitching status */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-semibold text-sm">Stitching</p>

            <StatusBadge complete={stitchingComplete}>
              {availableAssembly.length === 0
                ? "No Assembly Output"
                : stitchingComplete
                  ? "Complete"
                  : `${missingStitching.length} Missing`}
            </StatusBadge>
          </div>

          {availableAssembly.length === 0 ? (
            <p className="text-xs text-muted">
              No Assembly output lines found for this floor.
            </p>
          ) : missingStitching.length > 0 ? (
            <>
              <p className="text-xs text-muted">Missing Stitching Lines</p>

              <WorkHourList
                lines={missingStitching}
                types={["Cutting", "Stitching"]}
              />
            </>
          ) : (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              All corresponding Stitching lines found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LineChecker() {
  const [assemblyInput, setAssemblyInput] = useState("");
  const [stitchingInput, setStitchingInput] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  function checkAllLines() {
    if (!assemblyInput.trim()) {
      setError("Please paste Assembly output lines first.");
      setResults(null);
      return;
    }

    const assemblySet = getLineSet(assemblyInput);
    const stitchingSet = getLineSet(stitchingInput);

    if (assemblySet.size === 0) {
      setError("No valid Assembly line names were found.");
      setResults(null);
      return;
    }

    setError("");

    setResults({
      assemblySet,
      stitchingSet,
    });
  }

  return (
    <section className="space-y-5">
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <ClipboardCheck size={20} className="text-violet-500" />
          <h2 className="section-title">Output Line Checker</h2>
        </div>

        <div className="card-body space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Assembly Output Lines
              </label>

              <textarea
                className="textarea-field min-h-44 resize-y font-mono text-sm"
                placeholder={
                  "Paste Assembly lines here...\nS02-B3-Assembly-01\nS02-B3-Assembly-02"
                }
                value={assemblyInput}
                onChange={(event) => setAssemblyInput(event.target.value)}
              />

              <p className="mt-2 text-xs text-muted">
                Paste the Assembly output line names.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Stitching Output Lines
              </label>

              <textarea
                className="textarea-field min-h-44 resize-y font-mono text-sm"
                placeholder={
                  "Paste Stitching lines here...\nS02-B3-Stitching-01\nS02-B3-Stitching-02"
                }
                value={stitchingInput}
                onChange={(event) => setStitchingInput(event.target.value)}
              />

              <p className="mt-2 text-xs text-muted">
                Paste the Stitching output line names.
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              className="btn-primary flex items-center gap-2"
              onClick={checkAllLines}
            >
              <ClipboardCheck size={17} />
              Check All Lines
            </button>

            <button
              className="btn-secondary"
              onClick={() => {
                setAssemblyInput("");
                setStitchingInput("");
                setResults(null);
                setError("");
              }}
            >
              Clear All
            </button>
          </div>
        </div>
      </div>

      {results && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={19} className="text-violet-500" />
            <h2 className="section-title">Checking Results</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {floors.map((floor) => (
              <FloorResult
                key={floor}
                floor={floor}
                assemblySet={results.assemblySet}
                stitchingSet={results.stitchingSet}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
