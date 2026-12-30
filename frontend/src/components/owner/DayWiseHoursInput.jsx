const DAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

const miniInput =
  "w-full rounded-md border border-gray-200 px-2 py-1 text-xs text-primary outline-none focus:border-primary disabled:bg-gray-100 disabled:text-gray-400";

export const DayWiseHoursInput = ({ schedule = {}, onChange }) => {
  const updateDay = (dayKey, patch) => {
    const current = schedule[dayKey] || {};
    onChange({
      ...schedule,
      [dayKey]: {
        open: "",
        close: "",
        isClosed: false,
        breakStart: "",
        breakEnd: "",
        ...current,
        ...patch,
      },
    });
  };

  const applyMondayToAll = () => {
    const mon = schedule.mon || {
      open: "",
      close: "",
      isClosed: false,
      breakStart: "",
      breakEnd: "",
    };
    const next = {};
    for (const d of DAYS) {
      next[d.key] = { ...mon };
    }
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-secondary">
          Day-wise Timing & Break Time
        </span>
        <button
          type="button"
          onClick={applyMondayToAll}
          className="text-[11px] font-medium text-primary underline hover:opacity-80"
        >
          Copy Mon to all
        </button>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {DAYS.map(({ key, label }) => {
          const day = schedule[key] || {
            open: "",
            close: "",
            isClosed: false,
            breakStart: "",
            breakEnd: "",
          };
          const closed = Boolean(day.isClosed);

          return (
            <div
              key={key}
              className="rounded-lg border border-gray-200 bg-gray-50/60 p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">
                  {label}
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-secondary">
                  <input
                    type="checkbox"
                    checked={closed}
                    onChange={(e) =>
                      updateDay(key, { isClosed: e.target.checked })
                    }
                  />
                  Closed
                </label>
              </div>

              {!closed && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="mb-0.5 block text-[10px] text-secondary">
                        Open
                      </span>
                      <input
                        className={miniInput}
                        value={day.open || ""}
                        onChange={(e) =>
                          updateDay(key, { open: e.target.value })
                        }
                        placeholder="11:00 AM"
                      />
                    </div>
                    <div>
                      <span className="mb-0.5 block text-[10px] text-secondary">
                        Close
                      </span>
                      <input
                        className={miniInput}
                        value={day.close || ""}
                        onChange={(e) =>
                          updateDay(key, { close: e.target.value })
                        }
                        placeholder="11:59 PM"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="mb-0.5 block text-[10px] text-secondary">
                        Break Start (optional)
                      </span>
                      <input
                        className={miniInput}
                        value={day.breakStart || ""}
                        onChange={(e) =>
                          updateDay(key, { breakStart: e.target.value })
                        }
                        placeholder="3:00 PM"
                      />
                    </div>
                    <div>
                      <span className="mb-0.5 block text-[10px] text-secondary">
                        Break End (optional)
                      </span>
                      <input
                        className={miniInput}
                        value={day.breakEnd || ""}
                        onChange={(e) =>
                          updateDay(key, { breakEnd: e.target.value })
                        }
                        placeholder="6:00 PM"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
