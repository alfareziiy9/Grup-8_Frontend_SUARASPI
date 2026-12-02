import { useState, useEffect, useCallback } from "react";
import {
  Search,
  MapPin,
  ThumbsUp,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Handshake,
  Lock,
  Camera
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { reportService } from "../../services/reportService";
import { categoryService } from "../../services/categoryService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { formatDate, STATUS_CONFIG } from "../../utils/formatters";
import { ReportDetailModal } from "./ReportDetailModal";

const STATUS_OPTIONS = [
  "Semua",
  "Menunggu",
  "Diverifikasi",
  "Diteruskan",
  "Diproses",
  "Selesai",
  "Ditolak"
];

export function ReportsPage({ navigate }) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [reports, setReports] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("Semua");
  const [categoryId, setCategoryId] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    categoryService
      .getAll()
      .then((res) =>
        setCategories((res.data || []).filter((c) => c.default_visibility !== "private"))
      )
      .catch(() => {});
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await reportService.getAll({
        page,
        limit: 10,
        status,
        category_id: categoryId,
        search: debouncedSearch,
        sort
      });
      setReports(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: res.total || 0 });
    } catch (err) {
      setErrorMsg(err.message || "Gagal memuat daftar laporan.");
    } finally {
      setLoading(false);
    }
  }, [page, status, categoryId, debouncedSearch, sort]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleUpvote = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await reportService.upvote(id);
      setReports((prev) =>
        prev.map((item) => (item.id === id ? { ...item, upvotes: res.data.upvotes } : item))
      );
      showToast("Dukungan aspirasi tercatat.", "success");
    } catch (err) {
      showToast(err.message || "Gagal mencatat dukungan.", "error");
    }
  };

  const hasActiveFilter =
    Boolean(debouncedSearch) || status !== "Semua" || Boolean(categoryId) || sort !== "newest";

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatus("Semua");
    setCategoryId("");
    setSort("newest");
    setPage(1);
  };

  return (
    <div className="app-container py-8 sm:py-10 max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Laporan Lingkungan Publik
          </h1>
          <p className="text-base text-slate-600">
            Pantau perkembangan keluhan lingkungan dan keputusan resmi pengurus RT bersama warga.
          </p>
        </div>

        {!isAdmin && (
          <Button onClick={() => navigate("submit")} className="lg:hidden shrink-0">
            Buat Laporan
          </Button>
        )}
      </div>

      {/* Catatan Privasi Surat Ringkas */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-white border border-slate-200 border-l-4 border-l-emerald-700 text-sm text-slate-700">
        <div className="flex items-start sm:items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
          <span>
            Permohonan <strong>Surat Pengantar Pribadi</strong> tidak ditampilkan di sini demi privasi warga.
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigate("track")}
          className="font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer shrink-0"
        >
          Lacak Kode Tiket →
        </button>
      </div>

      {/* Filter 1 Baris Rapi */}
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <label htmlFor="public-report-search" className="sr-only">
              Cari laporan
            </label>
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="public-report-search"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari judul, lokasi, atau kode tiket..."
              className="w-full min-h-11 pl-10 pr-4 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter kategori"
              className="w-full min-h-11 px-3 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              <option value="">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter status"
              className="w-full min-h-11 px-3 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st === "Semua" ? "Semua Status" : st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Urutkan laporan"
              className="w-full min-h-11 px-3 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              <option value="newest">Terbaru</option>
              <option value="popular">Dukungan Terbanyak</option>
              <option value="oldest">Terlama</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600 pt-1">
          <span>
            Menampilkan <strong className="text-slate-900">{pagination.total}</strong> laporan
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Filter
            </button>
          )}
        </div>
      </Card>

      {/* Daftar Laporan (1 Kolom Datar — Mudah Dibaca Tanpa Terpotong) */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : errorMsg ? (
        <Card className="p-8 text-center space-y-4 border-l-4 border-l-rose-700">
          <p className="text-base font-bold text-slate-900">{errorMsg}</p>
          <Button variant="outline" onClick={loadReports}>
            <RotateCcw className="w-4 h-4" />
            Muat Ulang
          </Button>
        </Card>
      ) : reports.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Tidak Ada Laporan yang Cocok</h2>
          <p className="text-base text-slate-600 max-w-md mx-auto">
            Coba ubah kata kunci pencarian atau pilih kategori/status lain.
          </p>
          <div className="flex justify-center gap-3">
            {hasActiveFilter && (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filter
              </Button>
            )}
            {!isAdmin && (
              <Button onClick={() => navigate("submit")}>Buat Laporan Baru</Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {reports.map((report) => {
              const statusMeta = STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu;
              return (
                <article
                  key={report.id}
                  onClick={() => setSelectedReport(report)}
                  className="p-5 sm:p-6 hover:bg-emerald-50/30 transition-colors cursor-pointer flex flex-col md:flex-row gap-5"
                >
                  {report.cover_photo_url && (
                    <div className="md:w-44 shrink-0">
                      <img
                        src={report.cover_photo_url}
                        alt={report.title}
                        loading="lazy"
                        className="w-full h-40 md:h-32 object-cover rounded-md border border-slate-200"
                      />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-2.5">
                    {/* Baris Meta Atas: Kode · Kategori · Tanggal + 1 Badge Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                        <span className="font-mono font-bold text-emerald-800">
                          {report.tracking_code || `#${report.id}`}
                        </span>
                        <span>·</span>
                        <span className="font-medium text-slate-800">
                          {report.category_name || "Umum"}
                        </span>
                        <span>·</span>
                        <span>{formatDate(report.created_at)}</span>
                        {report.after_photo_count > 0 && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                              <Camera className="w-4 h-4" />
                              Ada Foto Hasil
                            </span>
                          </>
                        )}
                      </div>

                      <Badge variant={statusMeta.variant}>{report.status}</Badge>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 leading-snug">
                      {report.title}
                    </h2>

                    <p className="text-sm sm:text-base text-slate-700 line-clamp-2 leading-relaxed">
                      {report.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600 pt-0.5">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>{report.location}</span>
                      </span>
                      {report.assigned_party && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                          <Handshake className="w-4 h-4 shrink-0" />
                          <span>Penangan: {report.assigned_party}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="flex items-center gap-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => handleUpvote(e, report.id)}
                        >
                          <ThumbsUp className="w-4 h-4 text-emerald-700" />
                          Dukung ({report.upvotes || 0})
                        </Button>
                        <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                          <MessageSquare className="w-4 h-4" />
                          {report.response_count || 0} Tanggapan
                        </span>
                      </div>

                      <span className="text-sm font-semibold text-emerald-800">
                        Lihat Detail →
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
                Sebelumnya
              </Button>
              <span className="text-sm font-semibold text-slate-700 px-2">
                Halaman {pagination.page} dari {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                Berikutnya
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}

      <ReportDetailModal
        reportId={selectedReport?.id}
        initialReport={selectedReport}
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        onUpvoteSuccess={(id, upvotes) => {
          setReports((prev) => prev.map((r) => (r.id === id ? { ...r, upvotes } : r)));
        }}
      />
    </div>
  );
}
