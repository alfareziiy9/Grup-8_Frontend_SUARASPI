import { useState, useEffect, useCallback } from "react";
import { Calendar, MapPin, Megaphone, Copy, Share2, Link2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { activityService } from "../../services/activityService";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import {
  formatDateTime,
  ACTIVITY_TYPE_CONFIG,
  ACTIVITY_STATUS_CONFIG
} from "../../utils/formatters";
import {
  buildActivityWhatsAppMessage,
  copyTextToClipboard,
  openWhatsAppShare
} from "../../utils/whatsapp";

const TYPE_TABS = [
  { id: "Semua", label: "Semua Info" },
  { id: "rapat_rutin", label: "Rapat Rutin" },
  { id: "rapat_darurat", label: "Rapat Darurat" },
  { id: "kegiatan", label: "Kegiatan Lingkungan" },
  { id: "pengumuman", label: "Pengumuman RT" }
];

const splitEventDate = (iso) => {
  if (!iso) return { dayMonth: "-", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { dayMonth: formatDateTime(iso), time: "" };
  return {
    dayMonth: d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
  };
};

export function ActivitiesPage({ navigate }) {
  const { isAdmin } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();
  const [activities, setActivities] = useState([]);
  const [typeFilter, setTypeFilter] = useState("Semua");
  const [loading, setLoading] = useState(true);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await activityService.getAll({
        activity_type: typeFilter,
        limit: 30
      });
      setActivities(res.data || []);
    } catch (err) {
      showToast(err.message || "Gagal memuat info rapat & kegiatan.", "error");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, showToast]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleCopyWa = async (act) => {
    try {
      await copyTextToClipboard(buildActivityWhatsAppMessage(act, profile));
      showToast("Teks pengumuman untuk Grup WA sudah disalin.", "success");
    } catch {
      showToast("Gagal menyalin teks.", "error");
    }
  };

  return (
    <div className="app-container py-8 sm:py-10 max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Info Rapat &amp; Kegiatan RT
          </h1>
          {profile.meeting_schedule_note && (
            <p className="text-base text-slate-600">{profile.meeting_schedule_note}</p>
          )}
        </div>

        {!isAdmin && (
          <Button variant="outline" onClick={() => navigate("submit")} className="shrink-0">
            Usulkan Topik Rapat
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        {TYPE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTypeFilter(tab.id)}
            className={`min-h-10 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
              typeFilter === tab.id
                ? "bg-emerald-700 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Daftar Kronologis 1 Kolom Datar */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : activities.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <Megaphone className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Belum Ada Agenda pada Kategori Ini</h2>
          <p className="text-base text-slate-600">
            Jadwal rapat terbuka dan kegiatan lingkungan yang dipublikasikan pengurus RT akan tampil di sini.
          </p>
        </Card>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {activities.map((act) => {
            const typeMeta = ACTIVITY_TYPE_CONFIG[act.activity_type] || ACTIVITY_TYPE_CONFIG.kegiatan;
            const statusMeta = ACTIVITY_STATUS_CONFIG[act.status] || ACTIVITY_STATUS_CONFIG.Terjadwal;
            const { dayMonth, time } = splitEventDate(act.event_date);

            return (
              <article key={act.id} className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Kolom Tanggal Tegas di Kiri */}
                <div className="md:col-span-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-base">
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span>{dayMonth}</span>
                  </div>
                  {time && <div className="text-sm font-semibold text-slate-700">Pukul {time} WIB</div>}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </div>
                </div>

                {/* Kolom Konten di Kanan */}
                <div className="md:col-span-9 space-y-3">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-emerald-800">{typeMeta.label}</div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                      {act.title}
                    </h2>
                    <div className="flex items-start gap-1.5 text-sm text-slate-600 pt-0.5">
                      <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <span>{act.location}</span>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
                    {act.description}
                  </p>

                  {act.related_report_code && (
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate("track", { code: act.related_report_code })}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
                      >
                        <Link2 className="w-4 h-4" />
                        Terkait Laporan {act.related_report_code} →
                      </button>
                    </div>
                  )}

                  {act.minutes_summary && (
                    <div className="border-l-4 border-emerald-700 bg-emerald-50/40 pl-4 pr-3 py-3 space-y-1">
                      <div className="text-sm font-bold text-emerald-950">
                        Hasil / Notulensi Pelaksanaan
                      </div>
                      <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
                        {act.minutes_summary}
                      </p>
                    </div>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                    <span className="text-sm text-slate-600">Dicatat oleh {act.created_by_name}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleCopyWa(act)}>
                        <Copy className="w-4 h-4" />
                        Salin Teks
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openWhatsAppShare(buildActivityWhatsAppMessage(act, profile))}
                      >
                        <Share2 className="w-4 h-4" />
                        Bagikan WA
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
