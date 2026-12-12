import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronDown, MapPin, RotateCcw, Search, ThumbsUp } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { reportService } from "../../services/reportService";
import { categoryService } from "../../services/categoryService";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { formatDate, formatKelurahanShort, STATUS_CONFIG } from "../../utils/formatters";
import { ReportDetailModal } from "./ReportDetailModal";
import { swrCache } from "../../utils/swrCache";

export function ReportsPage({ navigate }) {
  const { isAdmin, isAuthenticated, user } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const userScope = user?.id || "guest";

  const [reports, setReports] = useState(
    () => swrCache.get(`reports:list:${userScope}:p1`)?.reports || []
  );
  const [categories, setCategories] = useState(
    () => swrCache.get("reports:meta")?.categories || []
  );
  const [categoryCounts, setCategoryCounts] = useState(
    () => swrCache.get("reports:meta")?.categoryCounts || {}
  );
  const [totalPublicAll, setTotalPublicAll] = useState(
    () => swrCache.get("reports:meta")?.totalPublicAll || 0
  );
  const [pagination, setPagination] = useState(
    () =>
      swrCache.get(`reports:list:${userScope}:p1`)?.pagination || {
        page: 1,
        totalPages: 1,
        total: 0
      }
  );
  const [loading, setLoading] = useState(() => !swrCache.get(`reports:list:${userScope}:p1`));
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const requestSeqRef = useRef(0);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);

  const [selectedReport, setSelectedReport] = useState(null);
  const [upvotingId, setUpvotingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([categoryService.getAll(), reportService.getStats()])
      .then(([catsRes, statsRes]) => {
        if (cancelled) return;
        const publicCategories = (catsRes.data || []).filter((c) => c.default_visibility !== "private");
        const byCat = statsRes?.data?.byCategory || [];
        const map = {};
        byCat.forEach((c) => {
          map[c.id] = c.count || 0;
        });
        const totalAll = statsRes?.data?.summary?.total || 0;

        setCategories(publicCategories);
        setCategoryCounts(map);
        setTotalPublicAll(totalAll);
        swrCache.set("reports:meta", {
          categories: publicCategories,
          categoryCounts: map,
          totalPublicAll: totalAll
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const loadReports = useCallback(
    async (targetPage = 1, append = false) => {
      const reqId = ++requestSeqRef.current;
      const isDefaultFirstPage = !append && targetPage === 1 && !categoryId && !debouncedSearch;
      const listCacheKey = `reports:list:${userScope}:p1`;
      const cachedList = isDefaultFirstPage ? swrCache.get(listCacheKey) : null;

      if (append) {
        setLoadingMore(true);
      } else if (cachedList) {
        setReports(cachedList.reports || []);
        setPagination(cachedList.pagination || { page: 1, totalPages: 1, total: 0 });
        setLoading(false);
      } else {
        setLoading(true);
      }

      setErrorMsg("");
      try {
        const res = await reportService.getAll({
          page: targetPage,
          limit: 8,
          category_id: categoryId,
          search: debouncedSearch,
          sort: "newest"
        });
        if (reqId !== requestSeqRef.current) return;
        const nextList = res.data || [];
        const nextPagination = res.pagination || { page: targetPage, totalPages: 1, total: res.total || 0 };
        setReports((prev) => (append ? [...prev, ...nextList] : nextList));
        setPagination(nextPagination);

        if (isDefaultFirstPage) {
          swrCache.set(listCacheKey, {
            reports: nextList,
            pagination: nextPagination
          });
        }
      } catch (err) {
        if (reqId !== requestSeqRef.current) return;
        if (!cachedList) {
          setErrorMsg(err.message || "Gagal memuat papan aspirasi.");
        }
      } finally {
        if (reqId === requestSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [categoryId, debouncedSearch, userScope]
  );

  useEffect(() => {
    loadReports(1, false);
  }, [loadReports]);

  const handleLoadMore = () => {
    if (page >= pagination.totalPages || loadingMore) return;
    const nextPage = page + 1;
    setPage(nextPage);
    loadReports(nextPage, true);
  };

  const handleUpvote = async (e, id) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Silakan login terlebih dahulu untuk mendukung aspirasi.", "info");
      navigate("login");
      return;
    }
    if (upvotingId) return;
    setUpvotingId(id);
    try {
      const res = await reportService.upvote(id);
      const nextUpvotes = res.data.upvotes;
      const nextUpvoted = Boolean(res.data.upvoted);
      setReports((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, upvotes: nextUpvotes, upvoted_by_me: nextUpvoted } : item
        )
      );
      showToast(
        nextUpvoted ? "Dukungan aspirasi tercatat." : "Dukungan aspirasi dibatalkan.",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Gagal mencatat dukungan.", "error");
    } finally {
      setUpvotingId(null);
    }
  };

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategoryId("");
    setPage(1);
  };

  const kelShort = formatKelurahanShort(profile.kelurahan);

  return (
    <div className="app-container py-8 sm:py-10 space-y-7">
      {/* Header Papan Aspirasi */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#d9f1e9] text-[#0e7d66] text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#0e7d66]" />
            {`Portal Aspirasi & Aduan ${profile.rt_label} ${kelShort}`}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#17211c] tracking-tight">
            {`Papan Aspirasi Warga ${profile.rt_label}`}
          </h1>
          <p className="text-sm sm:text-base text-[#5b6a62] max-w-xl leading-relaxed">
            Transparansi usulan perbaikan lingkungan, keluhan fasilitas gang, dan suara warga demi
            lingkungan rukun dan tertata.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#e6e0d4] text-xs sm:text-sm font-semibold text-[#17211c] shadow-2xs self-start md:self-center shrink-0">
          <span className="w-2 h-2 rounded-full bg-[#0e7d66]" />
          <span>
            Total <strong className="text-[#0e7d66]">{pagination.total || totalPublicAll}</strong> Usulan Aktif
          </span>
        </div>
      </div>

      {/* Bar Pencarian + Filter Kategori Pill */}
      <Card className="p-4 flex flex-col gap-3">
        <div className="relative w-full">
          <label htmlFor="public-report-search" className="sr-only">
            Cari aspirasi warga
          </label>
          <Search className="w-4 h-4 text-[#5b6a62] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="public-report-search"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari aspirasi warga (contoh: lampu, got, paving)..."
            className="w-full min-h-11 pl-10 pr-4 py-2 text-sm bg-[#eef8f4] border border-[#e6e0d4] rounded-xl text-[#17211c] placeholder:text-[#8a978e] focus:outline-none focus:bg-white focus:border-[#0e7d66]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCategoryId("");
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              categoryId === ""
                ? "bg-[#0e7d66] text-white"
                : "bg-[#eef8f4] text-[#284238] hover:bg-[#d9f1e9]"
            }`}
          >
            Semua ({totalPublicAll || pagination.total})
          </button>

          {categories.map((cat) => {
            const active = String(categoryId) === String(cat.id);
            const cnt = categoryCounts[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryId(String(cat.id));
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0e7d66] text-white"
                    : "bg-[#eef8f4] text-[#284238] hover:bg-[#d9f1e9]"
                }`}
              >
                {cat.name}
                {cnt !== undefined ? ` (${cnt})` : ""}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Grid Kartu Aspirasi 2 Kolom */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : errorMsg ? (
        <Card className="p-8 text-center space-y-4 border-l-4 border-l-rose-700">
          <p className="text-base font-bold text-[#17211c]">{errorMsg}</p>
          <Button variant="outline" onClick={() => loadReports(1, false)}>
            <RotateCcw className="w-4 h-4" />
            Muat Ulang
          </Button>
        </Card>
      ) : reports.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <h2 className="text-lg font-bold text-[#17211c]">Tidak Ada Aspirasi yang Cocok</h2>
          <p className="text-sm text-[#5b6a62] max-w-md mx-auto">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
          <div className="flex justify-center gap-3">
            {(debouncedSearch || categoryId) && (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filter
              </Button>
            )}
            {!isAdmin && (
              <Button onClick={() => navigate("submit")}>Sampaikan Aspirasi</Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reports.map((report) => {
              const statusMeta = STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu;
              const isUpvoted = Boolean(report.upvoted_by_me);
              return (
                <article
                  key={report.id}
                  onClick={() => setSelectedReport(report)}
                  className="bg-white border border-[#e6e0d4] hover:border-[#8fd4bd] rounded-2xl p-6 flex flex-col justify-between space-y-5 cursor-pointer transition-all shadow-[0_1px_3px_rgba(11,77,54,0.04)] hover:shadow-[0_6px_20px_rgba(11,77,54,0.08)]"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="neutral">{report.category_name || "Umum"}</Badge>
                      <Badge variant={statusMeta.variant}>{report.status}</Badge>
                    </div>

                    <div className="text-xs font-medium text-[#78867d]">
                      <span className="font-mono font-semibold">{report.tracking_code || `#${report.id}`}</span>{" "}
                      • {formatDate(report.created_at)}
                    </div>

                    <h2 className="text-lg font-extrabold text-[#17211c] leading-snug">
                      {report.title}
                    </h2>

                    <p className="text-sm text-[#5b6a62] line-clamp-2 leading-relaxed">
                      {report.description}
                    </p>

                    <div className="flex items-center gap-1.5 text-xs text-[#78867d] pt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0e7d66] shrink-0" />
                      <span className="truncate">{report.location}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-pressed={isUpvoted}
                    disabled={upvotingId === report.id}
                    onClick={(e) => handleUpvote(e, report.id)}
                    className={`w-full min-h-10 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      isUpvoted
                        ? "bg-[#d9f1e9] border-[#0e7d66] text-[#0e7d66]"
                        : "bg-white border-[#e6e0d4] text-[#245449] hover:bg-[#eef8f4] hover:border-[#0e7d66]/40"
                    }`}
                  >
                    <ThumbsUp
                      className="w-3.5 h-3.5 text-[#0e7d66]"
                      fill={isUpvoted ? "currentColor" : "none"}
                    />
                    <span>{report.upvotes || 0} Warga Mendukung</span>
                  </button>
                </article>
              );
            })}
          </div>

          {page < pagination.totalPages && (
            <div className="flex justify-center pt-2">
              <Button variant="outline" loading={loadingMore} onClick={handleLoadMore}>
                <ChevronDown className="w-4 h-4" />
                Muat Lebih Banyak Aspirasi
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
        onRequireLogin={() => {
          setSelectedReport(null);
          navigate("login");
        }}
        onUpvoteSuccess={(id, upvotes, upvoted) => {
          setReports((prev) =>
            prev.map((r) => (r.id === id ? { ...r, upvotes, upvoted_by_me: upvoted } : r))
          );
        }}
      />
    </div>
  );
}
