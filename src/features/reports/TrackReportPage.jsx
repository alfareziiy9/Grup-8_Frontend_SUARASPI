import { useState, useEffect, useCallback } from "react";
import { Search, AlertCircle } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { ReportDetailContent } from "../../components/reports/ReportDetailContent";
import { reportService } from "../../services/reportService";

export function TrackReportPage({ initialCode = "", navigate }) {
  const [code, setCode] = useState(initialCode);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const performTrack = useCallback(async (targetCode) => {
    const clean = targetCode.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg("");
    setHasSearched(true);
    try {
      const res = await reportService.trackByCode(clean);
      setReport(res.data);
    } catch (err) {
      setReport(null);
      setErrorMsg(err.message || "Kode tiket tidak ditemukan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      performTrack(initialCode);
    }
  }, [initialCode, performTrack]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performTrack(code);
  };

  return (
    <div className="app-container py-8 sm:py-10 max-w-4xl space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Lacak Progres Tiket
        </h1>
        <p className="text-base text-slate-600 max-w-2xl">
          Masukkan kode tiket untuk melihat perkembangan laporan lingkungan maupun permohonan surat pengantar pribadi Anda.
        </p>
      </div>

      <Card className="p-5 sm:p-6 space-y-3">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="track-code-input" className="sr-only">
              Kode Tiket Laporan
            </label>
            <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="track-code-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Masukkan kode tiket..."
              className="w-full min-h-12 pl-11 pr-4 py-2.5 text-base font-mono uppercase bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>
          <Button type="submit" size="lg" loading={loading} className="shrink-0">
            Cari Tiket
          </Button>
        </form>
        <p className="text-sm text-slate-600">
          Contoh format kode tiket: <span className="font-mono font-semibold text-slate-900">ASP-2026-0001</span>
        </p>
      </Card>

      {loading && <Skeleton className="h-64 w-full" />}

      {!loading && errorMsg && (
        <Card className="p-6 border-l-4 border-l-rose-700 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">{errorMsg}</h2>
              <p className="text-sm text-slate-600">
                Periksa kembali penulisan kode tiket Anda atau lihat daftar laporan lingkungan publik.
              </p>
            </div>
          </div>
          <div>
            <Button variant="outline" size="sm" onClick={() => navigate("reports")}>
              Lihat Laporan Publik
            </Button>
          </div>
        </Card>
      )}

      {!loading && hasSearched && report && (
        <Card className="p-5 sm:p-7 space-y-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
            {report.title}
          </h2>
          <ReportDetailContent report={report} mode="track" />
        </Card>
      )}
    </div>
  );
}
