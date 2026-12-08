import { useEffect, useState } from "react";
import { Check, Clock, FileText } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { reportService } from "../../services/reportService";
import { useRtProfile } from "../../context/RtProfileContext";
import { formatKelurahanShort } from "../../utils/formatters";

export function TransparencyPage() {
  const { profile } = useRtProfile();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    reportService
      .getStats()
      .then((res) => {
        if (!cancelled) setStats(res.data || null);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = stats?.summary || {};
  const total = summary.total || 0;
  const selesai = summary.selesai || 0;
  const dalamProses = summary.dalam_proses ?? (summary.diproses || 0) + (summary.diteruskan || 0);
  const menunggu = summary.menunggu || 0;
  const diverifikasi = summary.diverifikasi || 0;
  const diprosesActive = (summary.diproses || 0) + (summary.diteruskan || 0);
  const pct = (val) => (total > 0 ? ((val / total) * 100).toFixed(1) : "0.0");

  const publicCategories = (stats?.byCategory || []).filter(
    (c) => c.default_visibility !== "private"
  );

  const kelShort = formatKelurahanShort(profile.kelurahan);

  return (
    <div className="app-container py-10 sm:py-12 space-y-8">
      {/* Header Center */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#d9f1e9] text-[#0e7d66] text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#0e7d66]" />
          Portal Data {profile.rt_label} {kelShort}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#17211c] tracking-tight">
          Transparansi Layanan &amp; Aspirasi
        </h1>
        <p className="text-sm sm:text-base text-[#5b6a62] leading-relaxed">
          Data rekapitulasi penanganan laporan warga {profile.rt_label} {kelShort} secara terbuka,
          akuntabel, dan guyub rukun.
        </p>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        </div>
      ) : (
        <>
          {/* 3 KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5b6a62]">
                  TOTAL LAPORAN
                </span>
                <span className="w-9 h-9 rounded-xl bg-[#d9f1e9] text-[#0e7d66] inline-flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </span>
              </div>
              <div className="text-4xl font-extrabold text-[#17211c]">{total}</div>
              <p className="text-xs font-medium text-[#5b6a62]">
                100% Tercatat resmi di sistem RT
              </p>
            </Card>

            <Card className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5b6a62]">
                  LAPORAN SELESAI
                </span>
                <span className="w-9 h-9 rounded-xl bg-[#d9f1e9] text-[#0e7d66] inline-flex items-center justify-center">
                  <Check className="w-4 h-4" />
                </span>
              </div>
              <div className="text-4xl font-extrabold text-[#0e7d66]">{selesai}</div>
              <p className="text-xs font-medium text-[#5b6a62]">
                <strong className="text-[#0e7d66]">{pct(selesai)}%</strong> Tuntas ditangani bersama warga
              </p>
            </Card>

            <Card className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5b6a62]">
                  SEDANG DIPROSES
                </span>
                <span className="w-9 h-9 rounded-xl bg-[#fef3d6] text-[#b45309] inline-flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="text-4xl font-extrabold text-[#d97706]">{dalamProses}</div>
              <p className="text-xs font-medium text-[#5b6a62]">
                Tindak lanjut kerja bakti &amp; teknis
              </p>
            </Card>
          </div>

          {/* 2 Bottom Chart Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Status Penanganan Laporan */}
            <Card className="p-6 h-full flex flex-col justify-between space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#17211c]">
                    Status Penanganan Laporan
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5b6a62] mt-0.5">
                    Proporsi penanganan tindak lanjut aduan warga
                  </p>
                </div>
                <Badge variant="neutral">{total} Aduan</Badge>
              </div>

              {/* Multi-segment Horizontal Bar */}
              <div className="h-3.5 w-full rounded-full bg-[#eaf3ee] overflow-hidden flex">
                {total > 0 && (
                  <>
                    <div
                      style={{ width: `${(selesai / total) * 100}%` }}
                      className="bg-[#0e7d66] h-full"
                    />
                    <div
                      style={{ width: `${(diprosesActive / total) * 100}%` }}
                      className="bg-[#e57c16] h-full"
                    />
                    <div
                      style={{ width: `${((diverifikasi + menunggu) / total) * 100}%` }}
                      className="bg-[#8dbba3] h-full"
                    />
                  </>
                )}
              </div>

              <div className="space-y-3">
                <div className="px-4 py-3 rounded-xl bg-[#eef8f4] border border-[#e3efe9] flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2.5 font-semibold text-[#17211c]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0e7d66]" />
                    Selesai Ditangani
                  </span>
                  <span>
                    <strong className="text-[#0e7d66]">{selesai} Laporan</strong>{" "}
                    <span className="text-xs text-[#78867d]">({pct(selesai)}%)</span>
                  </span>
                </div>

                <div className="px-4 py-3 rounded-xl bg-[#eef8f4] border border-[#e3efe9] flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2.5 font-semibold text-[#17211c]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#e57c16]" />
                    Sedang Diproses / Diteruskan
                  </span>
                  <span>
                    <strong className="text-[#d97706]">{diprosesActive} Laporan</strong>{" "}
                    <span className="text-xs text-[#78867d]">({pct(diprosesActive)}%)</span>
                  </span>
                </div>

                <div className="px-4 py-3 rounded-xl bg-[#eef8f4] border border-[#e3efe9] flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2.5 font-semibold text-[#17211c]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#8dbba3]" />
                    Diverifikasi / Menunggu
                  </span>
                  <span>
                    <strong className="text-[#17211c]">
                      {diverifikasi + menunggu} Laporan
                    </strong>{" "}
                    <span className="text-xs text-[#78867d]">
                      ({pct(diverifikasi + menunggu)}%)
                    </span>
                  </span>
                </div>
              </div>
            </Card>

            {/* Distribusi Kategori Masalah */}
            <Card className="p-6 h-full flex flex-col space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#17211c]">
                    Distribusi Kategori Masalah
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5b6a62] mt-0.5">
                    Sebaran bidang aspirasi &amp; aduan di lingkungan RT
                  </p>
                </div>
                <Badge variant="neutral">{publicCategories.length} Kategori</Badge>
              </div>

              {publicCategories.length === 0 ? (
                <p className="text-sm text-[#5b6a62]">Belum ada data kategori.</p>
              ) : (
                <div className="space-y-4">
                  {publicCategories.map((cat, idx) => {
                    const barColors = [
                      "bg-[#0e7d66]",
                      "bg-[#15936f]",
                      "bg-[#d97706]",
                      "bg-[#5b6a62]"
                    ];
                    const widthPct =
                      cat.count > 0
                        ? Math.max(6, Math.round(((cat.count || 0) / Math.max(1, total)) * 100))
                        : 0;
                    return (
                      <div key={cat.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
                          <span className="text-[#17211c]">{cat.name}</span>
                          <span className="text-[#0e7d66]">{cat.count || 0} Laporan</span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-[#eaf5f0] overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
