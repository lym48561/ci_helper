import { useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import ExcelImporter from "../features/model-analysis/ExcelImporter";

export default function ModelAnalysis() {
  const [productionData, setProductionData] = useState([]);

  function handleDataImported(records) {
    setProductionData(records);
  }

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
              Production performance and root cause analysis by shoe model
            </p>
          </div>
        </div>
      </div>

      {/* Excel Import */}
      <ExcelImporter onDataImported={handleDataImported} />

      {/* Imported Data Summary */}
      {productionData.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="section-title">Imported Data Summary</h2>
            <p className="text-muted">
              Production records currently loaded into this session.
            </p>
          </div>

          <div className="card-body">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted">Total Records</p>
                <p className="text-2xl font-semibold">
                  {productionData.length}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted">Models</p>
                <p className="text-2xl font-semibold">
                  {new Set(productionData.map((item) => item.modelName)).size}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted">Production Lines</p>
                <p className="text-2xl font-semibold">
                  {new Set(productionData.map((item) => item.line)).size}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
