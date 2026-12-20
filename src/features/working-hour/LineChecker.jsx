import { useState } from "react";
import { ClipboardCheck } from "lucide-react";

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

function ProcessRow({ name }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="break-all">{name}</span>
      <span className="shrink-0 font-medium">0.1 W.H.</span>
    </div>
  );
}

function FloorResult({ floor, assemblySet, stitchingSet }) {
  const missingAssembly = [];
  const missingStitching = [];

  for (let number = 1; number <= totalLines; number++) {
    const assemblyLine = createLineName(floor, "Assembly", number);
    const stitchingLine = createLineName(floor, "Stitching", number);

    const assemblyExists = assemblySet.has(normalize(assemblyLine));
    const stitchingExists = stitchingSet.has(normalize(stitchingLine));

    if (!assemblyExists) {
      missingAssembly.push(number);
    } else if (!stitchingExists) {
      missingStitching.push(number);
    }
  }

  const hasIssues = missingAssembly.length > 0 || missingStitching.length > 0;

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="section-title">{floor}</h3>

        {hasIssues ? (
          <span className="badge-danger">
            {missingAssembly.length + missingStitching.length} issue(s)
          </span>
        ) : (
          <span className="badge-success">All OK</span>
        )}
      </div>

      {!hasIssues ? (
        <p className="text-sm text-muted">All lines are complete.</p>
      ) : (
        <div className="space-y-4">
          {/* Missing Assembly */}
          {missingAssembly.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold">Missing Assembly</p>

              <div className="space-y-3">
                {missingAssembly.map((number) => (
                  <div key={number} className="space-y-1">
                    <ProcessRow
                      name={createLineName(floor, "Assembly", number)}
                    />
                    <ProcessRow
                      name={createLineName(floor, "Cutting", number)}
                    />
                    <ProcessRow
                      name={createLineName(floor, "Stitching", number)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing Stitching */}
          {missingStitching.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold">Missing Stitching</p>

              <div className="space-y-3">
                {missingStitching.map((number) => (
                  <div key={number} className="space-y-1">
                    <ProcessRow
                      name={createLineName(floor, "Cutting", number)}
                    />
                    <ProcessRow
                      name={createLineName(floor, "Stitching", number)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function LineChecker() {
  const [assemblyInput, setAssemblyInput] = useState("");
  const [stitchingInput, setStitchingInput] = useState("");
  const [checked, setChecked] = useState(false);

  const assemblySet = getLineSet(assemblyInput);
  const stitchingSet = getLineSet(stitchingInput);

  function handleCheck() {
    setChecked(true);
  }

  function handleClear() {
    setAssemblyInput("");
    setStitchingInput("");
    setChecked(false);
  }

  return (
    <section className="space-y-5">
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <ClipboardCheck size={20} className="text-blue-600 dark:text-blue-400" />
          <h2 className="section-title">Line Checker</h2>
        </div>

        <div className="card-body">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Assembly Output Lines
              </label>

              <textarea
                className="textarea-field min-h-32 resize-y text-sm"
                placeholder="Paste Assembly output lines here..."
                value={assemblyInput}
                onChange={(event) => {
                  setAssemblyInput(event.target.value);
                  setChecked(false);
                }}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Stitching Output Lines
              </label>

              <textarea
                className="textarea-field min-h-32 resize-y text-sm"
                placeholder="Paste Stitching output lines here..."
                value={stitchingInput}
                onChange={(event) => {
                  setStitchingInput(event.target.value);
                  setChecked(false);
                }}
              />
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button type="button" className="btn-primary" onClick={handleCheck}>
              Check Lines
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={handleClear}
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {checked && (
        <div className="space-y-3">
          <h2 className="section-title">Checking Results</h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {floors.map((floor) => (
              <FloorResult
                key={floor}
                floor={floor}
                assemblySet={assemblySet}
                stitchingSet={stitchingSet}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
