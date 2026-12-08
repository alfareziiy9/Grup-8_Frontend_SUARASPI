import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Kalender bulanan agenda. `onSelectDate(key|null)` dipanggil saat tanggal dipilih/dilepas.
 * Tanggal beragenda diberi titik; hari ini diberi cincin.
 */
export function ActivityCalendar({ activities, selectedKey, onSelectDate }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const byDay = useMemo(() => {
    const map = new Map();
    for (const act of activities) {
      const d = new Date(act.event_date);
      if (Number.isNaN(d.getTime())) continue;
      const k = keyOf(d);
      map.set(k, (map.get(k) || 0) + 1);
    }
    return map;
  }, [activities]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Senin = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  const todayKey = keyOf(new Date());

  const title = cursor.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  return (
    <div className="bg-white border border-light-outline-variant/60 rounded-lg p-gutter-md">
      <div className="flex items-center justify-between mb-gutter-sm">
        <button
          type="button"
          aria-label="Bulan sebelumnya"
          onClick={() => setCursor(new Date(year, month - 1, 1))}
          className="min-h-12 min-w-12 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h2 className="font-title text-title-lg text-light-on-surface capitalize">{title}</h2>
        <button
          type="button"
          aria-label="Bulan berikutnya"
          onClick={() => setCursor(new Date(year, month + 1, 1))}
          className="min-h-12 min-w-12 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center font-label text-label-md text-light-on-surface-variant mb-1">
        {DAY_NAMES.map((n) => (
          <div key={n} className="py-1">
            {n}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={`b${i}`} />;
          const k = keyOf(d);
          const count = byDay.get(k) || 0;
          const selected = selectedKey === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => onSelectDate(selected ? null : k)}
              aria-pressed={selected}
              aria-label={`${d.getDate()} ${title}${count ? `, ${count} agenda` : ""}`}
              className={`min-h-12 rounded-md flex flex-col items-center justify-center gap-0.5 font-mono text-mono-md cursor-pointer transition-colors duration-180 ${
                selected
                  ? "bg-light-primary text-light-on-primary"
                  : k === todayKey
                    ? "ring-2 ring-light-primary text-light-on-surface hover:bg-light-surface-container-low"
                    : "text-light-on-surface hover:bg-light-surface-container-low"
              }`}
            >
              <span>{d.getDate()}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${count ? (selected ? "bg-white" : "bg-accent") : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
