import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays, MapPin, Clock } from "lucide-react";
import { activityService } from "../../services/activityService";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const TYPE_DOT = {
  rapat: "#0e7d66",
  kegiatan: "#15936f",
  kerja_bakti: "#15936f",
  pengumuman: "#e59f24",
  default: "#0e7d66"
};

function toDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}
function ymd(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Kalender agenda RT ringkas + daftar acara terdekat.
 * Mandiri: mengambil data dari activityService; aman saat kosong/gagal.
 */
export function AgendaCalendar({ title = "Kalender Agenda RT", onOpenAgenda }) {
  const [activities, setActivities] = useState([]);
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return { year: n.getFullYear(), month: n.getMonth() };
  });

  useEffect(() => {
    let cancelled = false;
    activityService
      .getAll({ limit: 100 })
      .then((res) => {
        if (!cancelled) setActivities(res?.data || []);
      })
      .catch(() => {
        if (!cancelled) setActivities([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const byDay = useMemo(() => {
    const map = {};
    for (const a of activities) {
      const d = toDate(a.event_date);
      if (!d) continue;
      const key = ymd(d);
      (map[key] = map[key] || []).push(a);
    }
    return map;
  }, [activities]);

  const upcoming = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return activities
      .map((a) => ({ a, d: toDate(a.event_date) }))
      .filter((x) => x.d && x.d >= now)
      .sort((x, y) => x.d - y.d)
      .slice(0, 3);
  }, [activities]);

  const first = new Date(cursor.year, cursor.month, 1);
  const startOffset = first.getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const today = new Date();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const move = (delta) => {
    setCursor((c) => {
      const m = c.month + delta;
      return { year: c.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
    });
  };

  return (
    <div className="bg-white border border-[#e6e0d4] rounded-2xl p-5 sm:p-6 shadow-[0_1px_3px_rgba(11,77,54,0.04)]">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#d9f1e9] text-[#0e7d66] inline-flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-[#17211c] truncate">{title}</h3>
            <p className="text-xs text-[#5b6a62]">
              {BULAN[cursor.month]} {cursor.year}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Bulan sebelumnya"
            className="w-9 h-9 rounded-lg border border-[#e6e0d4] text-[#0e7d66] inline-flex items-center justify-center hover:bg-[#eef8f4] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Bulan berikutnya"
            className="w-9 h-9 rounded-lg border border-[#e6e0d4] text-[#0e7d66] inline-flex items-center justify-center hover:bg-[#eef8f4] cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Grid kalender */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {HARI.map((h) => (
          <div key={h} className="text-[11px] font-bold text-[#9aa79e] py-1">
            {h}
          </div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} />;
          const isToday =
            d === today.getDate() &&
            cursor.month === today.getMonth() &&
            cursor.year === today.getFullYear();
          const key = `${cursor.year}-${cursor.month}-${d}`;
          const evts = byDay[key] || [];
          const has = evts.length > 0;
          return (
            <div
              key={key}
              title={has ? evts.map((e) => e.title).join(", ") : undefined}
              className={`relative aspect-square rounded-lg flex flex-col items-center justify-center text-sm ${
                isToday
                  ? "bg-[#0e7d66] text-white font-extrabold"
                  : has
                    ? "bg-[#d9f1e9] text-[#0e7d66] font-bold"
                    : "text-[#3a6358]"
              }`}
            >
              <span>{d}</span>
              {has && !isToday && (
                <span
                  className="absolute bottom-1 w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: TYPE_DOT[evts[0].activity_type] || TYPE_DOT.default }}
                />
              )}
              {has && isToday && <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-white" />}
            </div>
          );
        })}
      </div>

      {/* Agenda terdekat */}
      <div className="mt-5 pt-4 border-t border-[#ece7dd]">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0e7d66]">
            Agenda Terdekat
          </h4>
          {onOpenAgenda && (
            <button
              type="button"
              onClick={onOpenAgenda}
              className="text-xs font-bold text-[#0e7d66] hover:underline underline-offset-4 cursor-pointer"
            >
              Lihat semua
            </button>
          )}
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-[#5b6a62] py-2">Belum ada agenda terjadwal dalam waktu dekat.</p>
        ) : (
          <ul className="space-y-2.5">
            {upcoming.map(({ a, d }) => (
              <li key={a.id} className="flex items-start gap-3">
                <div className="w-11 shrink-0 text-center rounded-lg bg-[#eef8f4] border border-[#e6e0d4] py-1">
                  <div className="text-base font-extrabold text-[#0e7d66] leading-none">
                    {d.getDate()}
                  </div>
                  <div className="text-[10px] font-semibold text-[#5b6a62] uppercase">
                    {BULAN[d.getMonth()].slice(0, 3)}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17211c] leading-snug truncate">{a.title}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#5b6a62] mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0e7d66]" />
                      {d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
                    </span>
                    {a.location && (
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#0e7d66] shrink-0" />
                        <span className="truncate">{a.location}</span>
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
