import { useState, useEffect, useCallback, useRef } from "react";
import {
  Users,
  FileText,
  Bell,
  UserPlus,
  Edit3,
  Lock,
  Globe,
  CheckCheck,
  Link2,
  FileBadge2,
  Eye,
  EyeOff
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";
import { PageLoader, Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { familyService } from "../../services/familyService";
import { reportService } from "../../services/reportService";
import { notificationService } from "../../services/notificationService";
import {
  formatDate,
  formatDateTime,
  formatKelurahanShort,
  maskSensitiveNumber,
  STATUS_CONFIG,
  REQUEST_TYPE_LABELS,
  REQUEST_STATUS_CONFIG
} from "../../utils/formatters";
import { ReportDetailModal } from "../reports/ReportDetailModal";

export function CitizenPortalPage({ initialTab = "family", navigate }) {
  const { user, isAuthenticated, loadingAuth, refreshNotifications, refreshUser } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(
    ["family", "reports", "notifications"].includes(initialTab) ? initialTab : "family"
  );
  const [reportVisibilityFilter, setReportVisibilityFilter] = useState("all");

  const [familyData, setFamilyData] = useState(null);
  const [familyAccess, setFamilyAccess] = useState({
    isLinked: false,
    isHeadOfFamily: false,
    canManageFamily: false,
    memberId: null,
    memberName: null,
    memberRelation: null
  });
  const [changeRequests, setChangeRequests] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [revealedFamily, setRevealedFamily] = useState(null);
  const [revealingFamily, setRevealingFamily] = useState(false);
  const revealTimerRef = useRef(null);

  const [reqModal, setReqModal] = useState(null);
  const [reqForm, setReqForm] = useState({});
  const [reqReason, setReqReason] = useState("");
  const [showOptionalNewKk, setShowOptionalNewKk] = useState(false);
  const [submittingReq, setSubmittingReq] = useState(false);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, []);

  const hideRevealed = useCallback(() => {
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    setRevealedFamily(null);
  }, []);

  const handleToggleReveal = async () => {
    if (revealedFamily) {
      hideRevealed();
      return;
    }

    setRevealingFamily(true);
    try {
      const res = await familyService.revealMyFamily();
      const data = res.data;
      const membersById = {};
      (data.members || []).forEach((m) => {
        membersById[m.id] = { nik: m.nik, revealed: Boolean(m.revealed) };
      });
      setRevealedFamily({
        kk_number: data.kk_number,
        scope: data.scope,
        membersById
      });

      const ttlMs = (data.expiresInSeconds || 60) * 1000;
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      revealTimerRef.current = setTimeout(() => {
        setRevealedFamily(null);
        revealTimerRef.current = null;
      }, ttlMs);
    } catch (err) {
      showToast(err.message || "Gagal membuka tampilan No. KK / NIK.", "error");
    } finally {
      setRevealingFamily(false);
    }
  };

  useEffect(() => {
    if (["family", "reports", "notifications"].includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const loadAllPortalData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [famRes, repRes, notifRes] = await Promise.all([
        familyService.getMyFamily(),
        reportService.getAll({ mine: "true", limit: 50 }),
        notificationService.getAll()
      ]);
      setFamilyData(famRes.data?.family || null);
      setFamilyAccess(
        famRes.data?.access || {
          isLinked: Boolean(famRes.data?.family),
          isHeadOfFamily: false,
          canManageFamily: false,
          memberId: null,
          memberName: null,
          memberRelation: null
        }
      );
      setChangeRequests(famRes.data?.requests || []);
      setMyReports(repRes.data || []);
      setNotifications(notifRes.data || []);
      refreshNotifications();
    } catch (err) {
      showToast(err.message || "Gagal memuat data Portal Warga.", "error");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, refreshNotifications, showToast]);

  useEffect(() => {
    loadAllPortalData();
  }, [loadAllPortalData]);

  if (loadingAuth) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return (
      <div className="app-container py-12 flex justify-center">
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-900">
            Masuk untuk Mengakses Portal Warga
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Data Kartu Keluarga (KK), riwayat surat pengantar privat, dan notifikasi keputusan
            Pengurus RT hanya dapat diakses setelah masuk ke akun warga Anda.
          </p>
          <Button size="lg" onClick={() => navigate("login")} className="w-full">
            Masuk / Daftar Akun Warga
          </Button>
        </Card>
      </div>
    );
  }

  const openRequestModal = (mode, member = null) => {
    setReqReason("");
    setShowOptionalNewKk(false);
    if (mode === "link_family") {
      setReqForm({
        kk_number: "",
        nik: "",
        birth_date: "",
        full_name: user?.name || "",
        relation_to_head: "Kepala Keluarga",
        head_of_family: user?.name || "",
        address: user?.dusun || "",
        house_number: "",
        phone: user?.phone || "",
        housing_status: "Tetap"
      });
    } else if (mode === "update_family" && familyData) {
      setReqForm({
        head_of_family: familyData.head_of_family || "",
        address: familyData.address || "",
        house_number: familyData.house_number || "",
        phone: familyData.phone || "",
        housing_status: familyData.housing_status || "Tetap"
      });
    } else if (mode === "add_member") {
      setReqForm({
        full_name: "",
        nik: "",
        relation_to_head: "Anak",
        gender: "Laki-laki",
        birth_date: "",
        occupation: "",
        phone: ""
      });
    } else if (mode === "update_member" && member) {
      setReqForm({
        full_name: member.full_name || "",
        nik: "",
        relation_to_head: member.relation_to_head || "Anggota",
        gender: member.gender || "Laki-laki",
        birth_date: member.birth_date ? String(member.birth_date).slice(0, 10) : "",
        occupation: member.occupation || "",
        phone: member.phone || ""
      });
    } else {
      setReqForm({});
    }
    setReqModal({ mode, member });
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();

    if (reqModal.mode === "link_family") {
      if (!/^\d{16}$/.test(String(reqForm.kk_number || ""))) {
        showToast("Nomor Kartu Keluarga (KK) wajib tepat 16 digit angka.", "error");
        return;
      }
      if (!/^\d{16}$/.test(String(reqForm.nik || ""))) {
        showToast("NIK Anda wajib tepat 16 digit angka.", "error");
        return;
      }
      if (!reqForm.birth_date) {
        showToast("Tanggal lahir wajib diisi untuk verifikasi.", "error");
        return;
      }
    } else if (!reqReason || reqReason.trim().length < 5) {
      showToast("Mohon tuliskan alasan pengajuan perubahan (minimal 5 karakter).", "error");
      return;
    }

    setSubmittingReq(true);
    try {
      const payloadToSend = { ...reqForm };
      if (reqModal.mode === "update_member" && !payloadToSend.nik) {
        delete payloadToSend.nik;
      }
      const res = await familyService.submitChangeRequest({
        request_type: reqModal.mode,
        target_member_id: reqModal.member?.id || null,
        payload: payloadToSend,
        reason:
          reqReason.trim() ||
          "Pengajuan penautan akun warga dengan data Kartu Keluarga RT"
      });
      showToast(
        res.message || "Pengajuan berhasil dikirim. Menunggu verifikasi Pengurus RT.",
        "success"
      );
      setReqModal(null);
      await loadAllPortalData();
      refreshUser();
    } catch (err) {
      showToast(err.message || "Gagal mengirim pengajuan perubahan data KK.", "error");
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      refreshNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      refreshNotifications();
      showToast("Semua notifikasi ditandai sudah dibaca.", "success");
    } catch (err) {
      showToast(err.message || "Gagal memperbarui notifikasi.", "error");
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const hasPendingLink = changeRequests.some(
    (r) => r.request_type === "link_family" && r.status === "pending"
  );
  const filteredMyReports = myReports.filter((r) => {
    if (reportVisibilityFilter === "public") return r.visibility !== "private";
    if (reportVisibilityFilter === "private") return r.visibility === "private";
    return true;
  });

  return (
    <div className="app-container py-8 sm:py-10 max-w-5xl space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Halo, {user.name}
        </h1>
        <p className="text-base text-slate-600">
          Kelola data Kartu Keluarga, pantau laporan dan surat pengantar pribadi, serta baca pemberitahuan Pengurus RT.
        </p>
      </div>

      {/* Tab Bar Horizontal Penuh Ber-Underline (Tidak Pernah Terpotong 2 Baris) */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <nav className="flex items-center gap-1 sm:gap-2 min-w-max" aria-label="Menu Portal Warga">
          <button
            type="button"
            onClick={() => setActiveTab("family")}
            className={`min-h-12 inline-flex items-center gap-2 px-4 text-sm sm:text-base font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "family"
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            <Users className="w-4 h-4" />
            Data Keluarga (KK)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className={`min-h-12 inline-flex items-center gap-2 px-4 text-sm sm:text-base font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "reports"
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            <FileText className="w-4 h-4" />
            Laporan Saya ({myReports.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("notifications")}
            className={`min-h-12 inline-flex items-center gap-2 px-4 text-sm sm:text-base font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "notifications"
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notifikasi</span>
            {unreadCount > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
        </nav>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : activeTab === "family" ? (
        /* TAB DATA KELUARGA (KK) */
        <div className="space-y-6">
          {!familyData ? (
            <Card className="p-6 sm:p-8 space-y-4">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-xl font-extrabold text-slate-900">
                  Tautkan Akun dengan Data Kartu Keluarga (KK)
                </h2>
                <p className="text-base text-slate-700 leading-relaxed">
                  Masukkan <strong>16 digit Nomor KK</strong>, <strong>16 digit NIK</strong>, dan{" "}
                  <strong>Tanggal Lahir</strong> untuk menautkan akun ke data keluarga {profile.rt_label}.
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Setelah tertaut KK, Anda dapat melihat data keluarga dan mengajukan{" "}
                  <strong>Surat Pengantar Pribadi (Privat)</strong>. Sementara belum tertaut,
                  Anda tetap dapat mengirim <strong>Laporan Lingkungan (Publik)</strong>.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  size="lg"
                  onClick={() => openRequestModal("link_family")}
                  disabled={hasPendingLink}
                >
                  <Link2 className="w-4 h-4" />
                  {hasPendingLink
                    ? "Pengajuan Penautan Sedang Diverifikasi RT"
                    : "Ajukan Penautan Data KK"}
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("submit")}>
                  <Globe className="w-4 h-4" />
                  Kirim Laporan Lingkungan
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-5 sm:p-7 space-y-6">
              {/* Header Keluarga + Aksi Utama */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Keluarga {familyData.head_of_family}
                    </h2>
                    <Badge variant="success">
                      {familyAccess.isHeadOfFamily
                        ? "Kepala Keluarga"
                        : familyAccess.canManageFamily
                          ? `${familyAccess.memberRelation || "Anggota"} · Izin Kelola KK`
                          : familyAccess.memberRelation || "Anggota Keluarga"}
                    </Badge>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 pt-2 text-sm sm:text-base">
                    <div className="flex items-baseline gap-2">
                      <dt className="text-slate-600 shrink-0">No. KK:</dt>
                      <dd className="font-mono font-bold text-slate-900">
                        {revealedFamily
                          ? revealedFamily.kk_number
                          : maskSensitiveNumber(familyData.kk_number)}
                      </dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="text-slate-600 shrink-0">Status Hunian:</dt>
                      <dd className="font-semibold text-slate-900">{familyData.housing_status}</dd>
                    </div>
                    <div className="flex items-baseline gap-2 sm:col-span-2">
                      <dt className="text-slate-600 shrink-0">Alamat:</dt>
                      <dd className="font-medium text-slate-900">
                        {familyData.address}
                        {familyData.house_number ? ` (${familyData.house_number})` : ""}
                      </dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="text-slate-600 shrink-0">Telp / WA:</dt>
                      <dd className="font-medium text-slate-900">{familyData.phone || "-"}</dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleToggleReveal}
                    disabled={revealingFamily}
                  >
                    {revealedFamily ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {revealingFamily
                      ? "Membuka..."
                      : revealedFamily
                        ? "Samarkan KK/NIK"
                        : "Lihat No. KK & NIK"}
                  </Button>

                  {familyAccess.canManageFamily ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openRequestModal("update_family")}
                      >
                        <Edit3 className="w-4 h-4" />
                        Ubah Data KK
                      </Button>
                      <Button size="sm" onClick={() => openRequestModal("add_member")}>
                        <UserPlus className="w-4 h-4" />
                        Tambah Anggota
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={() => navigate("submit")}>
                      <FileBadge2 className="w-4 h-4" />
                      Ajukan Surat Pengantar
                    </Button>
                  )}
                </div>
              </div>

              {!familyAccess.canManageFamily && (
                <div className="p-4 rounded-md border-l-4 border-l-slate-500 bg-slate-50 text-sm text-slate-700">
                  Anda masuk sebagai <strong>{familyAccess.memberRelation || "Anggota Keluarga"}</strong>.
                  Anda dapat melihat daftar anggota KK, mengajukan surat pengantar pribadi, dan mengoreksi data diri sendiri. Perubahan data induk KK hanya dapat diajukan oleh Kepala Keluarga.
                </div>
              )}

              {/* Daftar Anggota Keluarga */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    Daftar Anggota Keluarga ({familyData.members?.length || 0} Orang)
                  </h3>
                  <span className="text-sm text-slate-600">
                    {revealedFamily
                      ? "No. KK & NIK terbuka sementara (otomatis tersamar dalam 60 detik)."
                      : "No. KK & NIK disamarkan demi privasi layar."}
                  </span>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-sm sm:text-base">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <th className="py-3 px-4">Nama Lengkap &amp; NIK</th>
                        <th className="py-3 px-4">Hubungan</th>
                        <th className="py-3 px-4">L/P &amp; Tgl Lahir</th>
                        <th className="py-3 px-4">Pekerjaan &amp; Kontak</th>
                        <th className="py-3 px-4 text-right">Pengajuan Perubahan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(familyData.members || []).map((m) => {
                        const isSelf =
                          familyAccess.memberId && Number(m.id) === Number(familyAccess.memberId);
                        const canEditThis = familyAccess.canManageFamily || isSelf;
                        const canDeleteThis = familyAccess.canManageFamily;
                        return (
                          <tr key={m.id} className="hover:bg-emerald-50/20">
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-slate-900">{m.full_name}</span>
                                {isSelf && <Badge variant="success">Akun Anda</Badge>}
                                {!isSelf && m.has_account && <Badge variant="info">Tertaut Akun</Badge>}
                              </div>
                              {m.nik && (
                                <div className="text-sm font-mono text-slate-600 mt-0.5">
                                  NIK:{" "}
                                  {revealedFamily?.membersById?.[m.id]?.revealed
                                    ? revealedFamily.membersById[m.id].nik
                                    : maskSensitiveNumber(m.nik)}
                                  {revealedFamily && !revealedFamily.membersById?.[m.id]?.revealed && (
                                    <span className="ml-2 font-sans text-xs text-slate-600">
                                      (Terlindung)
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                              {m.relation_to_head}
                            </td>
                            <td className="py-3.5 px-4 text-sm text-slate-700 whitespace-nowrap">
                              <div>{m.gender || "-"}</div>
                              <div>{m.birth_date ? formatDate(m.birth_date) : "-"}</div>
                            </td>
                            <td className="py-3.5 px-4 text-sm text-slate-700">
                              <div>{m.occupation || "-"}</div>
                              <div>{m.phone || "-"}</div>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {canEditThis || canDeleteThis ? (
                                <div className="inline-flex items-center gap-2">
                                  {canEditThis && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openRequestModal("update_member", m)}
                                    >
                                      Ubah
                                    </Button>
                                  )}
                                  {canDeleteThis && (
                                    <Button
                                      size="sm"
                                      variant="danger-outline"
                                      onClick={() => openRequestModal("remove_member", m)}
                                    >
                                      Ajukan Hapus
                                    </Button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-sm text-slate-500">Hanya baca</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          )}

          {/* Riwayat Pengajuan Perubahan KK — hanya tampil bila ada riwayat */}
          {changeRequests.length > 0 && (
            <Card className="p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Riwayat Pengajuan Data KK ({changeRequests.length})
                </h3>
                <p className="text-sm text-slate-600">
                  Setiap pengajuan akan diterapkan otomatis setelah diverifikasi Pengurus RT.
                </p>
              </div>

              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {changeRequests.map((req) => {
                  const statusMeta =
                    REQUEST_STATUS_CONFIG[req.status] || REQUEST_STATUS_CONFIG.pending;
                  return (
                    <div key={req.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-slate-900">
                            {REQUEST_TYPE_LABELS[req.request_type] || req.request_type}
                          </span>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </div>
                        <span className="text-sm text-slate-600">
                          {formatDateTime(req.created_at)}
                        </span>
                      </div>
                      {req.kk_number_input && (
                        <div className="text-sm font-mono text-slate-700">
                          No. KK: {maskSensitiveNumber(req.kk_number_input)}
                          {req.nik_input ? ` · NIK: ${maskSensitiveNumber(req.nik_input)}` : ""}
                        </div>
                      )}
                      <p className="text-sm sm:text-base text-slate-700">
                        <strong>Keterangan:</strong> {req.reason}
                      </p>
                      {req.review_note && (
                        <p className="text-sm sm:text-base text-emerald-950 border-l-4 border-emerald-700 bg-emerald-50/50 pl-3.5 py-2">
                          <strong>Catatan Pengurus RT ({req.reviewer_name || "Admin RT"}):</strong>{" "}
                          {req.review_note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      ) : activeTab === "reports" ? (
        /* TAB LAPORAN SAYA (PUBLIK & PRIVAT) */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: `Semua (${myReports.length})` },
                {
                  id: "public",
                  label: `Laporan Publik (${myReports.filter((r) => r.visibility !== "private").length})`
                },
                {
                  id: "private",
                  label: `Surat Privat (${myReports.filter((r) => r.visibility === "private").length})`
                }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportVisibilityFilter(opt.id)}
                  className={`min-h-10 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                    reportVisibilityFilter === opt.id
                      ? "bg-emerald-700 text-white"
                      : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Button size="sm" onClick={() => navigate("submit")} className="lg:hidden">
              Buat Laporan
            </Button>
          </div>

          {filteredMyReports.length === 0 ? (
            <Card className="p-8 text-center space-y-3">
              <p className="text-base text-slate-600">
                Belum ada laporan atau permohonan surat pada kategori ini.
              </p>
              <div>
                <Button onClick={() => navigate("submit")}>Buat Laporan / Pengajuan Surat</Button>
              </div>
            </Card>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {filteredMyReports.map((rep) => {
                const statusMeta = STATUS_CONFIG[rep.status] || STATUS_CONFIG.Menunggu;
                return (
                  <article
                    key={rep.id}
                    onClick={() => setSelectedReport(rep)}
                    className="p-5 sm:p-6 hover:bg-emerald-50/30 transition-colors cursor-pointer space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-mono font-bold text-emerald-800">
                          {rep.tracking_code}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600">{formatDate(rep.created_at)}</span>
                        {rep.visibility === "private" && (
                          <Badge variant="warning">
                            <Lock className="w-3.5 h-3.5" />
                            Surat Privat
                          </Badge>
                        )}
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">{rep.title}</h3>
                    <p className="text-sm sm:text-base text-slate-700 line-clamp-2 leading-relaxed">
                      {rep.description}
                    </p>

                    {rep.final_decision && (
                      <div className="border-l-4 border-emerald-700 bg-emerald-50/40 pl-3.5 py-2 text-sm sm:text-base text-slate-800">
                        <strong className="text-emerald-950">Keputusan Akhir:</strong>{" "}
                        {rep.final_decision}
                      </div>
                    )}

                    <div className="pt-1">
                      <span className="text-sm font-semibold text-emerald-800">
                        Lihat Detail &amp; Tanggapan →
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB NOTIFIKASI (Daftar Datar Tanpa Kartu-dalam-Kartu) */
        <Card className="overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Pemberitahuan Pengurus RT</h2>
              <p className="text-sm text-slate-600">
                Pembaruan status laporan, keputusan akhir Ketua RT, dan verifikasi data KK.
              </p>
            </div>
            {unreadCount > 0 && (
              <Button size="sm" variant="outline" onClick={handleMarkAllRead}>
                <CheckCheck className="w-4 h-4" />
                Tandai Semua Dibaca
              </Button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-8 text-center text-base text-slate-600">
              Belum ada notifikasi baru.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && handleMarkRead(n.id)}
                  className={`p-5 sm:px-6 transition-colors cursor-pointer space-y-2 ${
                    n.is_read
                      ? "bg-white hover:bg-slate-50"
                      : "bg-emerald-50/40 border-l-4 border-l-emerald-700 hover:bg-emerald-50/70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{n.title}</h3>
                    <span className="text-sm text-slate-600">{formatDateTime(n.created_at)}</span>
                  </div>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    {n.message}
                  </p>
                  {n.reference_code && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!n.is_read) handleMarkRead(n.id);
                        navigate("track", { code: n.reference_code });
                      }}
                      className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
                    >
                      Buka Tiket {n.reference_code} →
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Modal Pengajuan Penautan / Perubahan Data Keluarga */}
      <Modal
        isOpen={Boolean(reqModal)}
        onClose={() => setReqModal(null)}
        title={reqModal ? REQUEST_TYPE_LABELS[reqModal.mode] : "Ajukan Perubahan Data KK"}
        subtitle={
          reqModal?.mode === "link_family"
            ? "Masukkan 16 digit No. KK, 16 digit NIK, dan Tanggal Lahir Anda untuk diverifikasi Pengurus RT"
            : "Perubahan akan diterapkan otomatis setelah diverifikasi Pengurus RT"
        }
        size="md"
      >
        {reqModal && (
          <form onSubmit={handleSubmitRequest} className="space-y-4">
            {reqModal.mode === "link_family" && (
              <>
                <Input
                  label="Nomor Kartu Keluarga (16 Digit)"
                  inputMode="numeric"
                  maxLength={16}
                  value={reqForm.kk_number || ""}
                  onChange={(e) =>
                    setReqForm((p) => ({
                      ...p,
                      kk_number: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                    }))
                  }
                  placeholder="357817xxxxxxxxxx"
                  hint={`${(reqForm.kk_number || "").length}/16 digit angka`}
                  required
                />

                <Input
                  label="NIK Anda (16 Digit)"
                  inputMode="numeric"
                  maxLength={16}
                  value={reqForm.nik || ""}
                  onChange={(e) =>
                    setReqForm((p) => ({
                      ...p,
                      nik: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                    }))
                  }
                  placeholder="357817xxxxxxxxxx"
                  hint={`${(reqForm.nik || "").length}/16 digit angka sesuai KTP/KK`}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Tanggal Lahir"
                    type="date"
                    value={reqForm.birth_date || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, birth_date: e.target.value }))}
                    required
                  />
                  <Select
                    label="Hubungan dalam KK"
                    value={reqForm.relation_to_head || "Kepala Keluarga"}
                    onChange={(e) =>
                      setReqForm((p) => ({ ...p, relation_to_head: e.target.value }))
                    }
                  >
                    <option value="Kepala Keluarga">Kepala Keluarga</option>
                    <option value="Istri">Istri</option>
                    <option value="Suami">Suami</option>
                    <option value="Anak">Anak</option>
                    <option value="Orang Tua">Orang Tua</option>
                    <option value="Famili Lain">Famili Lain</option>
                  </Select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowOptionalNewKk((v) => !v)}
                  className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
                >
                  {showOptionalNewKk
                    ? "▾ Sembunyikan detail alamat (untuk KK baru)"
                    : "▸ Isi alamat & nama kepala keluarga (bila KK belum tercatat di RT)"}
                </button>

                {showOptionalNewKk && (
                  <div className="space-y-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <Input
                      label="Nama Kepala Keluarga"
                      value={reqForm.head_of_family || ""}
                      onChange={(e) =>
                        setReqForm((p) => ({ ...p, head_of_family: e.target.value }))
                      }
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Alamat / Gang"
                        value={reqForm.address || ""}
                        onChange={(e) => setReqForm((p) => ({ ...p, address: e.target.value }))}
                        placeholder={`Jl. ${formatKelurahanShort(profile.kelurahan)} Gang II`}
                      />
                      <Input
                        label="No. Rumah"
                        value={reqForm.house_number || ""}
                        onChange={(e) =>
                          setReqForm((p) => ({ ...p, house_number: e.target.value }))
                        }
                        placeholder="No. 14"
                      />
                    </div>
                    <Select
                      label="Status Hunian"
                      value={reqForm.housing_status || "Tetap"}
                      onChange={(e) =>
                        setReqForm((p) => ({ ...p, housing_status: e.target.value }))
                      }
                    >
                      <option value="Tetap">Tetap</option>
                      <option value="Kontrak">Kontrak</option>
                      <option value="Kos">Kos</option>
                      <option value="Menumpang">Menumpang</option>
                    </Select>
                  </div>
                )}
              </>
            )}

            {reqModal.mode === "update_family" && (
              <>
                <Input
                  label="Nama Kepala Keluarga"
                  value={reqForm.head_of_family || ""}
                  onChange={(e) => setReqForm((p) => ({ ...p, head_of_family: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Alamat / Gang"
                    value={reqForm.address || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, address: e.target.value }))}
                    required
                  />
                  <Input
                    label="No. Rumah"
                    value={reqForm.house_number || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, house_number: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nomor WA / HP"
                    value={reqForm.phone || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                  <Select
                    label="Status Hunian"
                    value={reqForm.housing_status || "Tetap"}
                    onChange={(e) => setReqForm((p) => ({ ...p, housing_status: e.target.value }))}
                  >
                    <option value="Tetap">Tetap</option>
                    <option value="Kontrak">Kontrak</option>
                    <option value="Kos">Kos</option>
                    <option value="Menumpang">Menumpang</option>
                  </Select>
                </div>
              </>
            )}

            {(reqModal.mode === "add_member" || reqModal.mode === "update_member") && (
              <>
                <Input
                  label="Nama Lengkap Anggota"
                  value={reqForm.full_name || ""}
                  onChange={(e) => setReqForm((p) => ({ ...p, full_name: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={
                      reqModal.mode === "update_member"
                        ? "NIK Baru (Kosongkan jika tetap)"
                        : "NIK (16 Digit, Opsional)"
                    }
                    inputMode="numeric"
                    maxLength={16}
                    value={reqForm.nik || ""}
                    onChange={(e) =>
                      setReqForm((p) => ({
                        ...p,
                        nik: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                      }))
                    }
                  />
                  <Select
                    label="Hubungan dalam KK"
                    value={reqForm.relation_to_head || "Anak"}
                    onChange={(e) =>
                      setReqForm((p) => ({ ...p, relation_to_head: e.target.value }))
                    }
                  >
                    <option value="Kepala Keluarga">Kepala Keluarga</option>
                    <option value="Istri">Istri</option>
                    <option value="Suami">Suami</option>
                    <option value="Anak">Anak</option>
                    <option value="Orang Tua">Orang Tua</option>
                    <option value="Famili Lain">Famili Lain</option>
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label="Jenis Kelamin"
                    value={reqForm.gender || "Laki-laki"}
                    onChange={(e) => setReqForm((p) => ({ ...p, gender: e.target.value }))}
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </Select>
                  <Input
                    label="Tanggal Lahir"
                    type="date"
                    value={reqForm.birth_date || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, birth_date: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Pekerjaan / Status"
                    value={reqForm.occupation || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, occupation: e.target.value }))}
                    placeholder="Pelajar / Wiraswasta / IRT"
                  />
                  <Input
                    label="No. HP (Opsional)"
                    value={reqForm.phone || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
              </>
            )}

            {reqModal.mode === "remove_member" && reqModal.member && (
              <div className="p-4 rounded-md border-l-4 border-l-rose-700 bg-rose-50/70 text-sm sm:text-base text-rose-950">
                Anda mengajukan penghapusan <strong>{reqModal.member.full_name}</strong> (
                {reqModal.member.relation_to_head}) dari daftar KK. Data baru berubah setelah
                disetujui Pengurus RT.
              </div>
            )}

            <Textarea
              label={
                reqModal.mode === "link_family"
                  ? "Catatan Tambahan untuk Ketua RT (Opsional)"
                  : "Alasan Perubahan"
              }
              rows={2}
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder={
                reqModal.mode === "link_family"
                  ? "Opsional: misal 'Akun atas nama istri/anak dari keluarga Budi Santoso'"
                  : "Contoh: Kelahiran anak baru / pindah domisili / koreksi nomor HP..."
              }
              required={reqModal.mode !== "link_family"}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setReqModal(null)}>
                Batal
              </Button>
              <Button type="submit" loading={submittingReq}>
                Kirim Pengajuan ke RT
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ReportDetailModal
        reportId={selectedReport?.id}
        initialReport={selectedReport}
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
      />
    </div>
  );
}
