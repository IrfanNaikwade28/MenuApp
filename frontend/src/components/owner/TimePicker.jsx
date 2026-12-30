import { useEffect, useRef, useState } from "react";
import { Clock, X } from "lucide-react";

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const PERIODS = ["AM", "PM"];

const parseTime = (value, fallback) => {
  const source = (value || fallback || "12:00 PM").trim();

  // Match 12-hour format like "11:00 AM", "3:30 pm"
  const match12 = source.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hour = parseInt(match12[1], 10);
    const minute = parseInt(match12[2], 10);
    const period = match12[3].toUpperCase();
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      return { hour, minute, period };
    }
  }

  // Fallback for 24-hour format like "15:30"
  const match24 = source.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h24 = parseInt(match24[1], 10);
    const minute = parseInt(match24[2], 10);
    if (h24 >= 0 && h24 <= 23 && minute >= 0 && minute <= 59) {
      const period = h24 >= 12 ? "PM" : "AM";
      const hour = h24 % 12 === 0 ? 12 : h24 % 12;
      return { hour, minute, period };
    }
  }

  return { hour: 12, minute: 0, period: "PM" };
};

const formatTime = ({ hour, minute, period }) =>
  `${hour}:${String(minute).padStart(2, "0")} ${period}`;

export const TimePicker = ({
  value = "",
  onChange,
  placeholder = "Select time",
  label = "Select Time",
  allowClear = false,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => parseTime(value, placeholder));
  const hourRef = useRef(null);
  const minuteRef = useRef(null);

  const openPicker = () => {
    if (disabled) return;
    setDraft(parseTime(value, placeholder));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Scroll selected hour and minute into view
    hourRef.current
      ?.querySelector(`[data-value="${draft.hour}"]`)
      ?.scrollIntoView({ block: "center" });
    minuteRef.current
      ?.querySelector(`[data-value="${draft.minute}"]`)
      ?.scrollIntoView({ block: "center" });

    return () => window.removeEventListener("keydown", handleKeyDown);
    // Only scroll/register when modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleConfirm = () => {
    onChange(formatTime(draft));
    setOpen(false);
  };

  const handleClear = () => {
    onChange("");
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={openPicker}
        className="flex w-full items-center justify-between rounded-md border border-gray-200 bg-white px-2 py-1 text-left text-xs outline-none transition-colors hover:border-gray-300 focus:border-primary disabled:bg-gray-100 disabled:text-gray-400"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={value ? "text-primary" : "text-secondary"}>
          {value || placeholder}
        </span>
        <Clock className="h-3.5 w-3.5 shrink-0 text-secondary" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={label}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-primary">{label}</h4>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1 text-secondary hover:bg-gray-100"
                aria-label="Close time picker"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 rounded-xl border border-gray-200 bg-back-secondary py-2.5 text-center text-2xl font-semibold tracking-wide text-primary">
              {formatTime(draft)}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <div className="mb-1 text-center text-[10px] font-medium uppercase tracking-wider text-secondary">
                  Hour
                </div>
                <div
                  ref={hourRef}
                  className="remove-scrollbar h-44 space-y-1 overflow-y-auto rounded-lg border border-gray-100 p-1"
                >
                  {HOURS.map((h) => {
                    const active = draft.hour === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        data-value={h}
                        onClick={() => setDraft((prev) => ({ ...prev, hour: h }))}
                        className={`w-full rounded-md py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "bg-primary text-white"
                            : "text-primary hover:bg-gray-100"
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1 text-center text-[10px] font-medium uppercase tracking-wider text-secondary">
                  Min
                </div>
                <div
                  ref={minuteRef}
                  className="remove-scrollbar h-44 space-y-1 overflow-y-auto rounded-lg border border-gray-100 p-1"
                >
                  {MINUTES.map((m) => {
                    const active = draft.minute === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        data-value={m}
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, minute: m }))
                        }
                        className={`w-full rounded-md py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "bg-primary text-white"
                            : "text-primary hover:bg-gray-100"
                        }`}
                      >
                        {String(m).padStart(2, "0")}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1 text-center text-[10px] font-medium uppercase tracking-wider text-secondary">
                  Period
                </div>
                <div className="flex h-44 flex-col justify-center gap-2 rounded-lg border border-gray-100 p-1">
                  {PERIODS.map((p) => {
                    const active = draft.period === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, period: p }))
                        }
                        className={`w-full rounded-md py-2.5 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-primary text-white"
                            : "text-primary hover:bg-gray-100"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              {allowClear && value ? (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Clear
                </button>
              ) : (
                <div />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-primary hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                >
                  Set
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
