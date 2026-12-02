import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { familyService } from "../../services/familyService";
import { useToast } from "../../context/ToastContext";
import { formatDateTime } from "../../utils/formatters";

const ACTION_CONFIG = {
  VIEW_FAMILY_LIST: { label: "Lihat Daftar KK", variant: "neutral" },
  VIEW_FAMILY_DETAIL: { label: "Lihat Detail KK", variant: "neutral" },
  REVEAL_FAMILY_SENSITIVE: { label: "Lihat NIK/KK (Admin)", variant: "warning" },
  REVEAL_OWN_FAMILY_SENSITIVE: { label: "Lihat NIK/KK (Warga)", variant: "info" },
  CREATE_FAMILY: { label: "Tambah KK", variant: "success" },
  UPDATE_FAMILY: { label: "Ubah KK", variant: "info" },
  DELETE_FAMILY: { label: "Hapus KK", variant: "danger" },
  ADD_MEMBER: { label: "Tambah Anggota", variant: "success" },
  UPDATE_MEMBER: { label: "Ubah Anggota", variant: "info" },
  DELETE_MEMBER: { label: "Hapus Anggota", variant: "danger" },
  UPDATE_MEMBER_PERMISSION: { label: "Ubah Izin Kelola KK", variant: "warning" },
  LINK_USER_FAMILY: { label: "Tautkan Akun Warga", variant: "info" },
  REVIEW_FAMILY_REQUEST: { label: "Verifikasi Pengajuan", variant: "success" },
  BULK_IMPORT_FAMILIES: { label: "Impor Massal CSV/Excel", variant: "success" }
};

export function AdminFamilyAuditLogSubtab() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("Semua");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await familyService.getAuditLogs({
        action: actionFilter,
        search: debouncedSearch,
        page,
        limit: 25
      });
      setLogs(res.data || []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      showToast(err.message || "Gagal memuat log aktivitas akses data KK.", "error");
    } finally {
      setLoading(false);
    }
  }, [actionFilter, debouncedSearch, page, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg bg-white border border-slate-200 border-l-4 border-l-emerald-700 text-sm text-slate-700 leading-relaxed">
        <strong className="text-slate-900">Catatan Keamanan Akses Data KK:</strong> Setiap
        aktivitas melihat No. KK/NIK asli, impor massal, atau perubahan anggota tercatat otomatis
        tanpa menyimpan nomor NIK/KK mentah di dalam riwayat.
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <label htmlFor="audit-log-search" className="sr-only">
            Cari log aktivitas
          </label>
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="audit-log-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pengguna, ringkasan aktivitas, atau alamat IP..."
            className="w-full min-h-11 pl-10 pr-4 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter jenis aktivitas"
          className="min-h-11 px-3.5 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
        >
          <option value="Semua">Semua Jenis Aktivitas</option>
          {Object.entries(ACTION_CONFIG).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
        <Button size="sm" variant="outline" onClick={loadLogs}>
          <RefreshCw className="w-4 h-4" />
          Muat Ulang
        </Button>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center text-base text-slate-600">
            Belum ada catatan aktivitas yang cocok dengan filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-600">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-4">Aktivitas</th>
                  <th className="py-3 px-4">Ringkasan</th>
                  <th className="py-3 px-4 text-right">Alamat IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.map((log) => {
                  const meta = ACTION_CONFIG[log.action] || {
                    label: log.action,
                    variant: "neutral"
                  };
                  return (
                    <tr key={log.id} className="hover:bg-emerald-50/20">
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{log.actor_name}</div>
                        <div className="text-xs text-slate-600 uppercase">{log.actor_role}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-slate-800 max-w-md">{log.summary}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right font-mono text-slate-600">
                        {log.ip_address || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3.5 border-t border-slate-200 text-sm text-slate-700">
            <span>
              Halaman <strong>{pagination.page}</strong> dari <strong>{pagination.totalPages}</strong>{" "}
              ({pagination.total} log)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
                Sebelumnya
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                Berikutnya
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
