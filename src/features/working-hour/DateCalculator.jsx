import { useState } from "react";
import { CalendarDays } from "lucide-react";

function formatDate(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

function getToday() {
  return formatDate(new Date());
}

function calculatePeriods(value) {
  const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (!match) {
    return { error: "Please enter a date in DD/MM/YYYY format." };
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const selectedDate = new Date(year, month - 1, day);

  if (
    year < 1000 ||
    selectedDate.getFullYear() !== year ||
    selectedDate.getMonth() !== month - 1 ||
    selectedDate.getDate() !== day
  ) {
    return { error: "Please enter a valid calendar date." };
  }

  // Current Month
  const currentStart = new Date(year, month - 1, 1);
  const currentEnd = new Date(year, month, 0);

  // Zero Period: selected day + 1 through previous month end
  const zeroStart = new Date(year, month - 2, day + 1);
  const zeroEnd = new Date(year, month - 1, 0);

  return {
    currentMonth: {
      start: formatDate(currentStart),
      end: formatDate(currentEnd),
    },

    zeroPeriod: {
      start: formatDate(zeroStart),
      end: formatDate(zeroEnd),
      valid: zeroStart <= zeroEnd,
    },
  };
}

function PeriodCard({ title, period, icon }) {
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center gap-2">
        {icon}
        <h3 className="section-title">{title}</h3>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted text-sm">Start Date</span>
          <strong className="text-sm">{period.start}</strong>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-muted text-sm">End Date</span>
          <strong className="text-sm">{period.end}</strong>
        </div>
      </div>
    </div>
  );
}

export default function DateCalculator() {
  const [workingDate, setWorkingDate] = useState(getToday());

  const result = calculatePeriods(workingDate);

  return (
    <section className="space-y-5">
      <div className="card">
        <div className="card-header flex items-center gap-2">
          <CalendarDays size={20} className="text-blue-600 dark:text-blue-400" />
          <h2 className="section-title">Working Date Calculator</h2>
        </div>

        <div className="card-body">
          <label className="mb-2 block text-sm font-medium">
            Select Working Date
          </label>

          <input
            type="text"
            className="input-field max-w-sm"
            placeholder="DD/MM/YYYY"
            value={workingDate}
            maxLength={10}
            onChange={(event) => setWorkingDate(event.target.value)}
          />

          <p className="mt-2 text-xs text-muted">
            Enter date using DD/MM/YYYY format.
          </p>

          {result.error && (
            <p className="mt-3 text-sm text-red-500">{result.error}</p>
          )}
        </div>
      </div>

      {!result.error && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PeriodCard
            title="Direct to Indirect"
            period={result.currentMonth}
            icon={<CalendarDays size={19} className="text-blue-600 dark:text-blue-400" />}
          />

          <div className="space-y-2">
            {result.zeroPeriod.valid ? (
              <PeriodCard
                title="Direct People to Zero W.H"
                period={result.zeroPeriod}
                icon={<CalendarDays size={19} className="text-emerald-500" />}
              />
            ) : (
              <div className="card p-5">
                <h3 className="section-title mb-2">Zero Period</h3>
                <p className="text-sm text-muted">
                  No valid date range exists for this selected day in the
                  previous month.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
