import { Clock3 } from "lucide-react";
import DateCalculator from "../features/working-hour/DateCalculator";
import LineChecker from "../features/working-hour/LineChecker";

export default function WorkingHour() {
  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Clock3 size={23} />
          </div>

          <div>
            <h1 className="page-title">Working Hour</h1>
            <p className="mt-1 text-sm text-muted">
              Working period calculation and output line checking
            </p>
          </div>
        </div>
      </div>

      <DateCalculator />

      <div className="border-t border-[var(--border-color)]" />

      <LineChecker />
    </div>
  );
}
